export const PRODUCT_IMAGE_PLACEHOLDER = "/images/product-placeholder.svg";

export function productImageSrc(images: string[] | undefined, index = 0) {
  return images?.[index] || images?.[0] || PRODUCT_IMAGE_PLACEHOLDER;
}
