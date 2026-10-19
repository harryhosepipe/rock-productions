import { expect, test, vi } from "vite-plus/test";
import { decodeImage } from "./decodeImage";

function imageFixture(complete = false, naturalWidth = 0) {
  const image = Object.assign(new EventTarget(), {
    complete,
    naturalWidth,
    decode: vi.fn<() => Promise<void>>(),
  });
  image.decode.mockRejectedValue(new DOMException("The source changed", "EncodingError"));
  return image as unknown as HTMLImageElement;
}

test("reveals an image after successful decoding", async () => {
  const image = imageFixture(true, 1600);
  image.decode = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  await expect(decodeImage(image)).resolves.toBeUndefined();
});

test("accepts a loaded image when responsive source selection interrupts decoding", async () => {
  await expect(decodeImage(imageFixture(true, 1600))).resolves.toBeUndefined();
});

test("waits for the replacement source to load after decoding is interrupted", async () => {
  const image = imageFixture();
  const revealed = vi.fn();
  const ready = decodeImage(image).then(revealed);
  await Promise.resolve();
  expect(revealed).not.toHaveBeenCalled();
  image.dispatchEvent(new Event("load"));
  await ready;
  expect(revealed).toHaveBeenCalledOnce();
});

test("rejects an image that has already failed to load", async () => {
  await expect(decodeImage(imageFixture(true))).rejects.toThrow("The source changed");
});

test("rejects a failed replacement source and cleans up its listeners", async () => {
  const image = imageFixture();
  const remove = vi.spyOn(image, "removeEventListener");
  const ready = expect(decodeImage(image)).rejects.toThrow("The source changed");
  await Promise.resolve();
  image.dispatchEvent(new Event("error"));
  await ready;
  expect(remove.mock.calls.map(([type]) => type)).toEqual(["load", "error"]);
});
