import type { NewsArticle } from "@shared/schema";

// Uploaded images are kept with the article so they survive Autoscale restarts
// and are available to every instance. Legacy images remain regular file paths.
const storedPrefix = "data:image/webp;base64,";
export const isStoredNewsImage = (image: string | null | undefined): image is string =>
  !!image && image.startsWith(storedPrefix);

export function publicNewsArticle(article: NewsArticle): NewsArticle {
  return {
    ...article,
    image: isStoredNewsImage(article.image)
      ? `/uploads/news/stored/${article.id}`
      : article.image,
  };
}

export function storedNewsImageBytes(image: string): Buffer {
  return Buffer.from(image.slice(storedPrefix.length), "base64");
}