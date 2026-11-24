import { Box, Button, Card, Container, Flex, Heading, Spinner, Stack, Text } from "@sanity/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useClient, useCurrentUser } from "sanity";
import {
  DOCUMENTS_QUERY,
  documentTitle,
  documentType,
  pendingChanges,
  rebuildInProgress,
  rebuildRequest,
  STATE_ID,
  STATE_QUERY,
  WEBSITE_TYPES,
  type PublishedDocument,
  type RebuildState,
} from "../websiteUpdates";

interface UpdatesData {
  documents: PublishedDocument[];
  state: RebuildState | null;
}

const QUERY = `{
  "documents": ${DOCUMENTS_QUERY},
  "state": ${STATE_QUERY}
}`;

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );
}

function ChangeList({
  title,
  changes,
}: {
  title: string;
  changes: ReturnType<typeof pendingChanges>;
}) {
  if (!changes.length) return null;
  return (
    <Stack gap={4}>
      <Heading as="h2" size={1}>
        {title} ({changes.length})
      </Heading>
      <Stack as="ul" gap={2}>
        {changes.map((change) => (
          <Card as="li" key={change.id} border radius={2} padding={3}>
            <Stack gap={3}>
              <Text weight="semibold">{documentTitle(change)}</Text>
              <Text size={1} muted>
                {documentType(change)} ·{" "}
                {change.kind === "added"
                  ? "New"
                  : change.kind === "removed"
                    ? "Unpublished or deleted"
                    : "Updated"}
                {change.kind !== "removed" && ` · ${dateLabel(change.updatedAt)}`}
              </Text>
            </Stack>
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}

export function WebsiteUpdates() {
  const studioClient = useClient({ apiVersion: "2025-02-19" });
  const client = useMemo(
    () => studioClient.withConfig({ useCdn: false, perspective: "published" }),
    [studioClient],
  );
  const currentUser = useCurrentUser();
  const [data, setData] = useState<UpdatesData | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let disposed = false;
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const next = await client.fetch<UpdatesData>(QUERY, {
          types: WEBSITE_TYPES,
          stateId: STATE_ID,
        });
        if (!disposed) {
          setData(next);
          setError("");
        }
      } catch {
        if (!disposed)
          setError("We couldn’t check your website updates. Check your connection and try again.");
      } finally {
        loading = false;
      }
    }
    void load();
    const interval = setInterval(() => void load(), 5_000);
    return () => {
      disposed = true;
      clearInterval(interval);
    };
  }, [client, refresh]);

  const rebuild = useCallback(async () => {
    setSending(true);
    setError("");
    try {
      // Writing this document fires the Sanity webhook that calls the Vercel Deploy Hook.
      const documents = await client.fetch<PublishedDocument[]>(DOCUMENTS_QUERY, {
        types: WEBSITE_TYPES,
      });
      await client.createOrReplace(rebuildRequest(documents));
      setRefresh((value) => value + 1);
    } catch {
      setError(
        "We couldn’t request a rebuild. You need permission to publish content. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }, [client]);

  const requestedAt = data?.state?.requestedAt;
  const inProgress = rebuildInProgress(requestedAt);
  const pending = pendingChanges(data?.state?.snapshot ?? [], data?.documents ?? []);
  const canPublish = Boolean(
    currentUser?.roles.some((role) => ["administrator", "editor", "developer"].includes(role.name)),
  );

  return (
    <Card height="fill" overflow="auto">
      <Container width={2} padding={[3, 4, 5]}>
        <Stack gap={5}>
          <Stack gap={3}>
            <Heading as="h1" size={3}>
              Website updates
            </Heading>
            <Text as="p">
              Publish your changes as usual. When you’re ready, rebuild once to update the live
              website.
            </Text>
            <Text as="p" size={1} muted>
              Drafts stay private and do not appear here.
            </Text>
          </Stack>

          <Box aria-live="polite" aria-atomic="true">
            <Card
              padding={4}
              border
              radius={2}
              tone={error ? "caution" : sending || inProgress ? "primary" : "positive"}
            >
              <Stack gap={4}>
                {!data ? (
                  <Flex gap={3} align="center">
                    <Spinner />
                    <Text>Checking for published changes…</Text>
                  </Flex>
                ) : sending ? (
                  <Text weight="semibold">Requesting your website rebuild…</Text>
                ) : inProgress ? (
                  <Stack gap={3}>
                    <Flex gap={3} align="center">
                      <Spinner />
                      <Text weight="semibold">Rebuilding your website…</Text>
                    </Flex>
                    <Text size={1}>
                      Your changes usually appear on the live website within a few minutes. Your
                      current website remains available until then. Anything you publish from now on
                      stays on the list for your next rebuild.
                    </Text>
                  </Stack>
                ) : pending.length ? (
                  <Text weight="semibold">
                    {pending.length} published {pending.length === 1 ? "item is" : "items are"}{" "}
                    waiting for a rebuild.
                  </Text>
                ) : (
                  <Text weight="semibold">Your website is up to date.</Text>
                )}
                {requestedAt && (
                  <Text size={1}>Last website rebuild requested: {dateLabel(requestedAt)}</Text>
                )}
                {data && !inProgress && !pending.length && requestedAt && (
                  <Text size={1}>
                    If the live website still doesn’t show your changes, rebuild again or contact
                    your website administrator.
                  </Text>
                )}
                {error && (
                  <Text role="alert" size={1}>
                    {error}
                  </Text>
                )}
                <Flex gap={3} wrap="wrap">
                  <Button
                    text={
                      sending
                        ? "Requesting rebuild…"
                        : inProgress && !pending.length
                          ? "Rebuilding…"
                          : "Rebuild website"
                    }
                    tone="primary"
                    disabled={
                      !data ||
                      Boolean(error) ||
                      sending ||
                      !canPublish ||
                      (inProgress && !pending.length)
                    }
                    onClick={() => void rebuild()}
                  />
                  <Button
                    as="a"
                    href="https://rock-productions.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    text="View live website"
                    mode="ghost"
                  />
                  <Button
                    text="Refresh status"
                    mode="bleed"
                    onClick={() => setRefresh((value) => value + 1)}
                  />
                </Flex>
                {!canPublish && (
                  <Text size={1}>Ask an editor or administrator to rebuild the website.</Text>
                )}
              </Stack>
            </Card>
          </Box>

          <ChangeList
            title={inProgress ? "Waiting for the next rebuild" : "Published changes waiting"}
            changes={pending}
          />
          {data && !pending.length && (
            <Text as="p" muted>
              No published changes are waiting. Publish an edit and it will appear here.
            </Text>
          )}
        </Stack>
      </Container>
    </Card>
  );
}
