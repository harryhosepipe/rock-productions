import { Box, Button, Card, Dialog, Flex, Grid, Stack, Text } from "@sanity/ui";
import { useId, useState } from "react";
import {
  SanityDefaultPreview,
  getPublishedId,
  set,
  useEditState,
  useFormValue,
  type ObjectInputProps,
} from "sanity";
import {
  fallbackOpeningImage,
  galleryPhotoChoices,
  openingImageFrom,
  shownOpeningImage,
  type AboutImage,
  type OpeningImageDocument,
} from "../aboutOpeningImage";

function Photo({ image, title }: { image: AboutImage; title: string }) {
  const media = { _type: "image", asset: { _type: "reference", _ref: image.asset?._ref ?? "" } };
  return (
    <Box aria-hidden>
      <SanityDefaultPreview
        media={media}
        title={title}
        layout="media"
        mediaDimensions={{ width: 600, height: 400, aspect: 1.5, fit: "crop" }}
      />
    </Box>
  );
}

/**
 * About page opening photograph. While the field is empty, shows the photograph the published page
 * uses instead, so editors can see what is live and keep or change it. The form holds the draft,
 * so the published document comes from the edit state; a draft that reorders the gallery is
 * called out. Keeps the native image input for uploading, replacing, cropping, and removing.
 */
export function OpeningImageInput(props: ObjectInputProps<AboutImage>) {
  const documentId = useFormValue(["_id"]) as string | undefined;
  const documentType = useFormValue(["_type"]) as string | undefined;
  const editState = useEditState(getPublishedId(documentId ?? ""), documentType ?? "");
  const gallery = useFormValue(["gallery"]) as AboutImage[] | undefined;
  const choices = galleryPhotoChoices(gallery);
  const empty = !props.value?.asset?._ref;
  const live = editState.ready
    ? shownOpeningImage(editState.published as OpeningImageDocument | null)
    : undefined;
  const next = empty ? fallbackOpeningImage(gallery) : undefined;
  const shown = live ?? next;
  const changesOnPublish = Boolean(live && next && next.assetId !== live.assetId);
  const [open, setOpen] = useState(false);
  const dialogId = useId();
  const readOnly = Boolean(props.readOnly);

  const choose = (image: AboutImage) => {
    if (readOnly) return;
    props.onChange(set(openingImageFrom(image)));
    setOpen(false);
  };

  return (
    <Stack gap={3}>
      {empty && editState.ready && shown && (
        <Card padding={3} radius={2} border tone="primary">
          <Flex gap={3} align="center" wrap="wrap">
            <Box style={{ width: 180, flexShrink: 0 }}>
              <Photo image={shown.image} title={shown.label} />
            </Box>
            <Stack gap={3} flex={1} style={{ minWidth: 220 }}>
              <Text size={1} weight="semibold">
                {live ? "On the published page now" : "Will show on the page"}
              </Text>
              <Text size={1} muted>
                {live && !live.isFallback
                  ? `The published page uses this opening photograph: “${live.label}”. It has been removed in your unpublished changes.`
                  : `No opening photograph is set, so the page uses the first behind-the-scenes photograph: “${shown.label}”. It changes whenever that gallery is reordered.`}
              </Text>
              {changesOnPublish && next && (
                <Text size={1}>
                  Your unpublished changes reorder the gallery, so after publishing the page will
                  use “{next.label}” instead.
                </Text>
              )}
              <Flex gap={2} wrap="wrap">
                <Button
                  mode="ghost"
                  text="Keep this photograph"
                  disabled={readOnly}
                  onClick={() => choose(shown.image)}
                />
                <Button
                  mode="ghost"
                  text="Choose a different one"
                  disabled={readOnly}
                  onClick={() => setOpen(true)}
                />
              </Flex>
            </Stack>
          </Flex>
        </Card>
      )}
      {props.renderDefault(props)}
      {!empty && choices.length > 0 && (
        <Box>
          <Button
            mode="ghost"
            text="Choose from behind-the-scenes photographs"
            disabled={readOnly}
            onClick={() => setOpen(true)}
          />
        </Box>
      )}
      {open && (
        <Dialog
          id={dialogId}
          header="Choose the opening photograph"
          width={3}
          onClose={() => setOpen(false)}
        >
          <Box padding={4}>
            <Stack gap={4}>
              <Text as="p" size={1} muted>
                Pick one of the behind-the-scenes photographs. Its description and framing are
                copied too. To use a new photograph, close this and upload it to the field.
              </Text>
              <Grid gridTemplateColumns={[1, 2, 3]} gap={3}>
                {choices.map(({ key, assetId, image, label }) => {
                  const selected = assetId === props.value?.asset?._ref;
                  return (
                    <Button
                      key={key}
                      mode="ghost"
                      padding={3}
                      textAlign="left"
                      selected={selected}
                      aria-pressed={selected}
                      aria-label={`Use ${label} as the opening photograph`}
                      onClick={() => choose(image)}
                    >
                      <Stack gap={3}>
                        <Photo image={image} title={label} />
                        <Text size={1}>{label}</Text>
                      </Stack>
                    </Button>
                  );
                })}
              </Grid>
            </Stack>
          </Box>
        </Dialog>
      )}
    </Stack>
  );
}
