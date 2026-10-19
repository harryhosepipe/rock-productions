import { Box, Button, Dialog, Grid, Stack, Text } from "@sanity/ui";
import { useId } from "react";
import { Preview, useFormValue, type AssetSource, type AssetSourceComponentProps } from "sanity";
import { projectImageChoices, type ProjectImageDocument } from "../projectImages";

export function ProjectImageSource({
  onClose,
  onSelect,
  schemaType,
  selectedAssets,
}: AssetSourceComponentProps) {
  const document = useFormValue([]) as ProjectImageDocument | undefined;
  const choices = projectImageChoices(document);
  const selected = new Set(selectedAssets.map((asset) => asset._id));
  const dialogId = useId();

  return (
    <Dialog id={dialogId} header="Project images" width={3} onClose={onClose}>
      <Box padding={4}>
        <Stack gap={4}>
          <Text as="p" size={1} muted>
            Choose from this project's current cover and photo gallery. To add a different
            photograph, upload it to the cover field or add it to this project's Photo gallery.
          </Text>
          {choices.length ? (
            <Grid gridTemplateColumns={[1, 2, 3]} gap={3}>
              {choices.map(({ assetId, image, label }) => (
                <Button
                  key={assetId}
                  mode="ghost"
                  padding={3}
                  textAlign="left"
                  selected={selected.has(assetId)}
                  aria-pressed={selected.has(assetId)}
                  aria-label={`Use ${label} as cover`}
                  onClick={() => onSelect([{ kind: "assetDocumentId", value: assetId }])}
                >
                  <Stack gap={3}>
                    {schemaType && <Preview schemaType={schemaType} value={image} layout="media" />}
                    <Text size={1}>{label}</Text>
                  </Stack>
                </Button>
              ))}
            </Grid>
          ) : (
            <Text as="p" size={1}>
              No project images yet. Close this picker to upload a cover or add photos to the
              gallery.
            </Text>
          )}
        </Stack>
      </Box>
    </Dialog>
  );
}

export const projectImageSource: AssetSource = {
  name: "project-images",
  title: "Project images",
  component: ProjectImageSource,
};
