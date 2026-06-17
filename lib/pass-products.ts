export type PassProduct = {
  slug: "five-class-pass" | "ten-class-pass";
  name: string;
  credits: number;
  pricePence: number;
  description: string;
};

export const passProducts: PassProduct[] = [
  {
    slug: "five-class-pass",
    name: "5 Class Pass",
    credits: 5,
    pricePence: 6500,
    description: "Good for trying a month of regular classes.",
  },
  {
    slug: "ten-class-pass",
    name: "10 Class Pass",
    credits: 10,
    pricePence: 12000,
    description: "Best value if you dance most weeks.",
  },
];

export function getPassProduct(slug: string) {
  return passProducts.find((product) => product.slug === slug) ?? null;
}
