package route

import (
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
	"golang.org/x/crypto/scrypt"
)

func TestSessionLifecycle(t *testing.T) {
	uri := os.Getenv("DESK_TEST_MONGODB_URI")
	if uri == "" {
		t.Skip("set DESK_TEST_MONGODB_URI to run MongoDB integration tests")
	}
	client, err := mongo.Connect(options.Client().ApplyURI(uri).SetServerSelectionTimeout(5 * time.Second))
	if err != nil {
		t.Fatal(err)
	}
	ctx := t.Context()
	defer client.Disconnect(ctx)
	db := client.Database("desk_test_" + bson.NewObjectID().Hex())
	defer db.Drop(ctx)
	original := connect
	connect = func() (*mongo.Database, error) { return db, nil }
	defer func() { connect = original }()
	hash, err := scrypt.Key([]byte("test-password"), []byte("test-salt"), 16384, 8, 1, 64)
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Collection("users").InsertOne(ctx, bson.M{"_id": "owner", "username": "demo", "salt": "test-salt", "hash": hex.EncodeToString(hash), "attempts": 0, "window": time.Now()})
	if err != nil {
		t.Fatal(err)
	}

	call := func(action string, cookie *http.Cookie, wantUser string) *http.Response {
		t.Helper()
		method, handler := http.MethodPost, POST
		if action == "session" {
			method, handler = http.MethodGet, GET
		}
		req := httptest.NewRequest(method, "https://desk.test/api/auth?action="+action, strings.NewReader(`{"username":"demo","password":"test-password"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Origin", "https://desk.test")
		req.Header.Set("X-Forwarded-Proto", "https")
		if cookie != nil {
			req.AddCookie(cookie)
		}
		w := httptest.NewRecorder()
		handler(w, req)
		var response struct{ User string }
		if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &response) != nil || response.User != wantUser {
			t.Fatalf("%s: %d %s", action, w.Code, w.Body.String())
		}
		return w.Result()
	}
	call("session", nil, "")
	cookies := call("login", nil, "demo").Cookies()
	if len(cookies) != 1 || !cookies[0].HttpOnly || !cookies[0].Secure || cookies[0].MaxAge <= 0 {
		t.Fatal("missing session cookie or attributes")
	}
	call("session", cookies[0], "demo")
	cleared := call("logout", cookies[0], "").Cookies()
	if len(cleared) != 1 || cleared[0].MaxAge >= 0 {
		t.Fatal("logout did not expire cookie")
	}
	call("session", cookies[0], "")
	if n, err := db.Collection("sessions").CountDocuments(ctx, bson.M{}); err != nil || n != 0 {
		t.Fatalf("sessions after logout: %d, %v", n, err)
	}
}
