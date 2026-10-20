import { SearchIcon } from "@sanity/icons/Search";
import { Box, Button, Card, Dialog, Flex, Grid, Spinner, Stack, Text, TextInput } from "@sanity/ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  SanityDefaultPreview,
  set,
  unset,
  useClient,
  type ObjectInputProps,
  type Reference,
} from "sanity";
import { locationCategories } from "../locationCategories";
import {
  LOCATION_PICKER_QUERY,
  locationPickerHighlights,
  locationPickerResults,
  type CategoryImageReferences,
  type LocationPickerItem,
} from "../locationPicker";
import type { LocationHighlight } from "../../src/lib/locationHighlights";

interface LibraryState {
  locations: LocationPickerItem[];
  highlights: LocationHighlight[];
  loading: boolean;
  error: boolean;
  refresh: () => void;
}
const LibraryContext = createContext<LibraryState | null>(null);

// Keep native field wrappers, validation, presence, and field-level patches.
export function LocationCategoryImagesInput(props: ObjectInputProps<CategoryImageReferences>) {
  const studioClient = useClient({ apiVersion: "2026-10-16" });
  const client = useMemo(
    () => studioClient.withConfig({ perspective: "published", useCdn: false }),
    [studioClient],
  );
  const [locations, setLocations] = useState<LocationPickerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    client
      .fetch<LocationPickerItem[]>(LOCATION_PICKER_QUERY, {}, { signal: controller.signal })
      .then((items) => {
        if (!controller.signal.aborted) setLocations(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [client, revision]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = client
      .listen(
        '*[_type in ["location", "sanity.imageAsset"] && !(_id in path("drafts.**")) && !(_id in path("versions.**"))]',
        {},
        { includeResult: false },
      )
      .subscribe({
        next: () => {
          clearTimeout(timer);
          timer = setTimeout(refresh, 300);
        },
        error: () => setError(true),
      });
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener("focus", refresh);
    };
  }, [client, refresh]);

  const highlights = useMemo(
    () => locationPickerHighlights(locations, props.value),
    [locations, props.value],
  );
  return (
    <LibraryContext.Provider value={{ locations, highlights, loading, error, refresh }}>
      {props.renderDefault(props)}
    </LibraryContext.Provider>
  );
}

function LocationPhoto({
  location,
  large = false,
}: {
  location: LocationHighlight["location"];
  large?: boolean;
}) {
  const image = {
    ...location.image,
    _type: "image",
    asset: { _type: "reference", _ref: location.image.asset._id },
  };
  return (
    <Box
      role="img"
      aria-label={location.image.alt || location.name}
      style={large ? { width: "100%", maxWidth: "72vh", marginInline: "auto" } : undefined}
    >
      <Box aria-hidden>
        <SanityDefaultPreview
          media={image}
          title={location.name}
          layout="media"
          mediaDimensions={{
            width: large ? 1500 : 600,
            height: large ? 1000 : 400,
            aspect: 1.5,
            fit: "crop",
          }}
        />
      </Box>
    </Box>
  );
}

export function LocationPhotoInput(props: ObjectInputProps<Reference>) {
  const library = useContext(LibraryContext);
  const category = locationCategories.find(({ value }) => value === props.path.at(-1));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [previewId, setPreviewId] = useState<string>();
  const [limit, setLimit] = useState(24);
  const dialogId = useId();
  const searchId = useId();
  const chooseButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const previewTriggerId = useRef<string | undefined>(undefined);
  const previewButtons = useRef(new Map<string, HTMLButtonElement>());
  const previewBack = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      if (previewId) previewBack.current?.focus();
      else if (previewTriggerId.current && previewButtons.current.has(previewTriggerId.current))
        previewButtons.current.get(previewTriggerId.current)?.focus();
      else searchInput.current?.focus();
    }
  }, [open, previewId]);

  if (!library || !category) return props.renderDefault(props);
  const selectedId = props.value?._ref;
  const current = library.highlights.find(({ value }) => value === category.value)?.location;
  const invalid = Boolean(selectedId && selectedId !== current?._id);
  const results = locationPickerResults(library.locations, category.value, query);
  const preview = library.locations.find(
    (location) => location._id === previewId && location.categories.includes(category.value),
  );
  const readOnly = Boolean(props.readOnly);

  const close = () => {
    setOpen(false);
    setPreviewId(undefined);
    requestAnimationFrame(() => chooseButton.current?.focus());
  };
  const choose = (location: LocationPickerItem) => {
    if (readOnly || library.loading || library.error) return;
    props.onChange(set({ _type: "reference", _ref: location._id }));
    close();
  };
  const showGallery = () => {
    setQuery("");
    setLimit(24);
    setPreviewId(undefined);
    previewTriggerId.current = undefined;
    setOpen(true);
    library.refresh();
  };

  return (
    <Stack gap={3}>
      {library.loading && !current ? (
        <Flex align="center" gap={3}>
          <Spinner />
          <Text size={1}>Loading photographs…</Text>
        </Flex>
      ) : current ? (
        <Grid gridTemplateColumns={[1, 1, 2]} gap={4}>
          <LocationPhoto location={current} />
          <Stack gap={3}>
            <Text weight="semibold" size={1}>
              {current.name}
            </Text>
            <Text size={1} muted>
              {selectedId && !invalid ? "Your selection" : "Automatic selection"}
            </Text>
            {invalid && (
              <Text as="p" size={1}>
                Your saved photograph is unavailable for this category. The automatic photograph is
                shown instead.
              </Text>
            )}
            <Text as="p" size={1} muted>
              {current.image.alt}
            </Text>
          </Stack>
        </Grid>
      ) : !library.error ? (
        <Text as="p" size={1}>
          No published photographs in this category yet. Add one in Locations, then return here.
        </Text>
      ) : null}
      {library.error && (
        <Card padding={3} tone="critical" radius={2} role="alert">
          <Stack gap={3}>
            <Text as="p" size={1}>
              Couldn’t load the location library. Your saved selection has not changed.
            </Text>
            <Button text="Retry" mode="ghost" onClick={library.refresh} />
          </Stack>
        </Card>
      )}
      <Flex gap={2} wrap="wrap">
        <Button
          id={props.id}
          ref={chooseButton}
          onFocus={props.elementProps.onFocus}
          onBlur={props.elementProps.onBlur}
          text="Choose photograph"
          aria-label={`Choose photograph for ${category.title}`}
          mode="ghost"
          disabled={readOnly || library.loading || library.error}
          onClick={showGallery}
        />
        {selectedId && (
          <Button
            text="Use automatic selection"
            mode="bleed"
            disabled={readOnly}
            onClick={() => props.onChange(unset())}
          />
        )}
      </Flex>
      {open && (
        <Dialog
          id={dialogId}
          header={`Choose photograph — ${category.title}`}
          width={4}
          onClose={close}
          footer={
            <Flex padding={3} gap={3} justify="space-between">
              <Button text="Cancel" mode="bleed" onClick={close} />
              {preview && (
                <Button
                  text="Use this photograph"
                  tone="primary"
                  disabled={readOnly || library.loading || library.error}
                  onClick={() => choose(preview)}
                />
              )}
            </Flex>
          }
        >
          <Box padding={[3, 4]}>
            <Stack gap={4}>
              {library.loading && (
                <Flex align="center" gap={3}>
                  <Spinner />
                  <Text size={1}>Refreshing photographs…</Text>
                </Flex>
              )}
              {library.error && (
                <Card padding={3} tone="critical" role="alert">
                  <Stack gap={3}>
                    <Text as="p" size={1}>
                      Couldn’t refresh the library. Try again before choosing a photograph.
                    </Text>
                    <Button text="Retry" onClick={library.refresh} />
                  </Stack>
                </Card>
              )}
              {previewId ? (
                <>
                  <Button
                    ref={previewBack}
                    text="Back to photographs"
                    mode="bleed"
                    onClick={() => setPreviewId(undefined)}
                  />
                  {preview ? (
                    <>
                      <LocationPhoto location={preview} large />
                      <Text weight="semibold">{preview.name}</Text>
                      <Text as="p" size={1} muted>
                        {preview.image.alt || preview.description}
                      </Text>
                    </>
                  ) : (
                    <Text as="p">
                      This photograph is no longer available in this category. Choose another
                      photograph.
                    </Text>
                  )}
                </>
              ) : (
                <>
                  <Text as="p" size={1} muted>
                    Published photographs in {category.title.toLowerCase()}. Preview an image to see
                    it larger, or choose it for the homepage.
                  </Text>
                  <Stack gap={2}>
                    <Text as="label" htmlFor={searchId} size={1}>
                      Search photographs
                    </Text>
                    <TextInput
                      id={searchId}
                      ref={searchInput}
                      icon={SearchIcon}
                      placeholder="Search photographs…"
                      value={query}
                      onChange={(event) => {
                        setQuery(event.currentTarget.value);
                        setLimit(24);
                      }}
                    />
                  </Stack>
                  <Text as="p" size={1} muted role="status">
                    {results.length} {results.length === 1 ? "photograph" : "photographs"}
                  </Text>
                  {!results.length && !library.loading && !library.error && (
                    <Text as="p" size={1}>
                      {query
                        ? "No matching photographs. Try a different search."
                        : "No published photographs in this category yet."}
                    </Text>
                  )}
                  <Grid gridTemplateColumns={[1, 1, 2, 3]} gap={4}>
                    {results.slice(0, limit).map((location) => (
                      <Card
                        key={location._id}
                        padding={2}
                        radius={2}
                        border
                        tone={location._id === current?._id ? "primary" : "default"}
                      >
                        <Stack gap={3}>
                          <Button
                            ref={(element) => {
                              if (element) previewButtons.current.set(location._id, element);
                              else previewButtons.current.delete(location._id);
                            }}
                            padding={0}
                            mode="bleed"
                            aria-label={`Preview ${location.name}`}
                            onClick={() => {
                              previewTriggerId.current = location._id;
                              setPreviewId(location._id);
                            }}
                          >
                            <LocationPhoto location={location} />
                          </Button>
                          <Text as="p" weight="semibold" size={1}>
                            {location.name}
                          </Text>
                          {location._id === current?._id && (
                            <Text size={1} muted>
                              {selectedId && !invalid
                                ? "Selected photograph"
                                : "Current automatic photograph"}
                            </Text>
                          )}
                          <Button
                            text="Use this photograph"
                            mode="ghost"
                            disabled={readOnly || library.loading || library.error}
                            aria-label={`Use ${location.name}`}
                            onClick={() => choose(location)}
                          />
                        </Stack>
                      </Card>
                    ))}
                  </Grid>
                  {results.length > limit && (
                    <Button
                      text="Show more photographs"
                      mode="ghost"
                      onClick={() => setLimit((value) => value + 24)}
                    />
                  )}
                </>
              )}
            </Stack>
          </Box>
        </Dialog>
      )}
    </Stack>
  );
}
