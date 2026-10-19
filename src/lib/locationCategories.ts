export const locationCategories = [
  { title: "Coast & beaches", value: "coast" },
  { title: "Towns & streets", value: "towns" },
  { title: "Countryside", value: "countryside" },
  { title: "Architecture & heritage", value: "heritage" },
  { title: "Interiors", value: "interiors" },
  { title: "Pools & terraces", value: "leisure" },
  { title: "Harbours & boats", value: "harbours" },
  { title: "Transport & industry", value: "industry" },
];

export function locationTypeLabels(categories: string[]) {
  return locationCategories
    .filter((category) => categories.includes(category.value))
    .map((category) => category.title);
}
