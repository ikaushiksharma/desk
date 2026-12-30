package route

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
	"golang.org/x/crypto/scrypt"
	"net/http"
	"os"
	"sync"
	"time"
)

var connect = sync.OnceValues(func() (*mongo.Database, error) {
	uri, ok := os.LookupEnv("MONGODB_URI")
	if !ok || uri == "" {
		return nil, os.ErrInvalid
	}
	client, err := mongo.Connect(options.Client().ApplyURI(uri).SetMaxPoolSize(5).SetServerSelectionTimeout(6 * time.Second))
	if err != nil {
		return nil, err
	}
	return client.Database("desk"), nil
})

func GET(w http.ResponseWriter, r *http.Request)  { handle(w, r) }
func POST(w http.ResponseWriter, r *http.Request) { handle(w, r) }
func handle(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Content-Type", "application/json")
	fail := func(code int, msg string) { w.WriteHeader(code); json.NewEncoder(w).Encode(bson.M{"error": msg}) }
	unavailable := func() { fail(503, "Desk database is unavailable. Check the server configuration.") }
	action := r.URL.Query().Get("action")
	secure := os.Getenv("VERCEL") != "" || r.Header.Get("X-Forwarded-Proto") == "https"
	scheme := "http://"
	if secure {
		scheme = "https://"
	}
	if r.Method == "POST" && (r.Header.Get("Origin") != scheme+r.Host || r.Header.Get("Content-Type") != "application/json") {
		fail(403, "Invalid origin.")
		return
	}
	db, err := connect()
	if err != nil {
		unavailable()
		return
	}
	sessions := db.Collection("sessions")
	ctx := r.Context()
	result := bson.M{"configured": true}
	cookie := http.Cookie{Name: "desk.sid", HttpOnly: true, Secure: secure, SameSite: http.SameSiteStrictMode, Path: "/", MaxAge: -1}
	digest := func(value string) string { sum := sha256.Sum256([]byte(value)); return hex.EncodeToString(sum[:]) }
	if action == "session" && r.Method == "GET" || action == "logout" && r.Method == "POST" {
		if c, e := r.Cookie(cookie.Name); e == nil {
			key := bson.M{"_id": digest(c.Value)}
			if action == "logout" {
				_, err = sessions.DeleteOne(ctx, key)
				http.SetCookie(w, &cookie)
			} else {
				key["expires"] = bson.M{"$gt": time.Now()}
				var session struct{ Username string }
				err = sessions.FindOne(ctx, key).Decode(&session)
				if err == nil {
					result["user"] = session.Username
				}
			}
			if err != nil && err != mongo.ErrNoDocuments {
				unavailable()
				return
			}
		}
	} else if action == "login" && r.Method == "POST" {
		var input struct{ Username, Password string }
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 5120)).Decode(&input) != nil {
			fail(400, "Invalid login.")
			return
		}
		users := db.Collection("users")
		var owner struct {
			Username, Salt, Hash string
			Attempts             int
			Window               time.Time
		}
		key := bson.M{"_id": "owner"}
		if users.FindOne(ctx, key).Decode(&owner) != nil {
			unavailable()
			return
		}
		if time.Since(owner.Window) > time.Minute {
			_, err = users.UpdateOne(ctx, key, bson.M{"$set": bson.M{"window": time.Now(), "attempts": 0}})
			if err != nil {
				unavailable()
				return
			}
		}
		if users.FindOneAndUpdate(ctx, bson.M{"_id": "owner", "attempts": bson.M{"$lt": 8}}, bson.M{"$inc": bson.M{"attempts": 1}}).Err() != nil {
			fail(429, "Try again in one minute.")
			return
		}
		hash, e := scrypt.Key([]byte(input.Password), []byte(owner.Salt), 16384, 8, 1, 64)
		if e != nil || subtle.ConstantTimeCompare([]byte(hex.EncodeToString(hash)), []byte(owner.Hash)) != 1 || owner.Username != input.Username {
			fail(401, "Check your username and password.")
			return
		}
		users.UpdateOne(ctx, key, bson.M{"$set": bson.M{"attempts": 0}})
		token := make([]byte, 32)
		rand.Read(token)
		cookie.Value = hex.EncodeToString(token)
		cookie.MaxAge = 43200
		_, err = sessions.InsertOne(ctx, bson.M{"_id": digest(cookie.Value), "username": owner.Username, "expires": time.Now().Add(12 * time.Hour)})
		if err != nil {
			unavailable()
			return
		}
		http.SetCookie(w, &cookie)
		result["user"] = owner.Username
	} else {
		fail(404, "Unknown endpoint.")
		return
	}
	json.NewEncoder(w).Encode(result)
}
