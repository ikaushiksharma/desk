import type { StarterFile } from "./types.ts";

/** Downloads a starter file, inside a zipped folder if it has one. */
export async function downloadStarter({ name, text, folder }: StarterFile) {
  let blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  if (folder) {
    const { strToU8, zipSync } = await import("fflate");
    const zip = zipSync({ [folder]: { [name]: strToU8(text) } });
    blob = new Blob([zip], { type: "application/zip" });
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = folder ? folder + ".zip" : name;
  link.click();
  // Let the browser start the download before releasing the file.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
