import { ImagesIcon } from "@sanity/icons/Images";
import { defineField } from "sanity";
import { locationCategories } from "../locationCategories";
import { LocationCategoryImagesInput, LocationPhotoInput } from "../components/LocationPhotoPicker";

export const locationCategoryImages = defineField({
  name: "categoryImages",
  title: "Photograph for each category",
  type: "object",
  icon: ImagesIcon,
  options: { collapsible: false },
  components: { input: LocationCategoryImagesInput },
  description:
    "The homepage carousel shows one photograph per category in the order below. Choose from your Locations library, or leave a category empty to use an automatic selection. Edit photographs, crops, and image descriptions in Locations.",
  fields: locationCategories.map(({ title, value }) =>
    defineField({
      name: value,
      title,
      type: "reference",
      to: [{ type: "location" }],
      components: { input: LocationPhotoInput },
      description: `Choose the photograph that represents ${title.toLowerCase()}.`,
      options: {
        disableNew: true,
        filter: "$category in categories && defined(image.asset._ref)",
        filterParams: { category: value },
      },
      validation: (rule) =>
        rule.custom(async (reference, context) => {
          if (!reference?._ref) return true;
          const valid = await context
            .getClient({ apiVersion: "2026-10-16" })
            .withConfig({ perspective: "published" })
            .fetch<boolean>(
              `count(*[_id == $id && _type == "location" && $category in categories
                && defined(image.asset._ref)]) == 1`,
              { id: reference._ref, category: value },
            );
          return (
            valid ||
            `Choose a published location photograph in ${title}, or clear this field to use an automatic selection.`
          );
        }),
    }),
  ),
});
