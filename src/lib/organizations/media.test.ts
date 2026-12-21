import { describe, expect, it } from "vitest";
import { checkImage, videoEmbedUrl } from "./media";

describe("videoEmbedUrl", () => {
  it("reconnaît les liens YouTube", () => {
    const e = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ";
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(e);
    expect(videoEmbedUrl("youtu.be/dQw4w9WgXcQ")).toBe(e);
    expect(videoEmbedUrl("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toBe(e);
  });
  it("reconnaît les liens Vimeo", () => {
    expect(videoEmbedUrl("https://vimeo.com/123456789")).toBe("https://player.vimeo.com/video/123456789");
  });
  it("refuse les autres sites et les liens vides", () => {
    expect(videoEmbedUrl("https://exemple.com/video.mp4")).toBeNull();
    expect(videoEmbedUrl("")).toBeNull();
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=<script>")).toBeNull();
  });
});

describe("checkImage", () => {
  it("accepte JPG, PNG, WebP jusqu'à 3 Mo", () => {
    expect(checkImage({ type: "image/jpeg", size: 500_000 }).ok).toBe(true);
    expect(checkImage({ type: "image/gif", size: 500 }).ok).toBe(false);
    expect(checkImage({ type: "image/png", size: 4 * 1024 * 1024 }).ok).toBe(false);
  });
});
