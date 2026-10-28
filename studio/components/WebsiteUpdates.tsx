import { Box, Button, Card, Container, Flex, Heading, Spinner, Stack, Text } from "@sanity/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useClient, useCurrentUser } from "sanity";
import {
  buildExpired,
  DOCUMENTS_QUERY,
  documentTitle,
  documentType,
  pendingChanges,
  REQUEST_TYPE,
  STATE_ID,
  WEBSITE_TYPES,
  type DeploymentState,
  type PublishedDocument,
} from "../../publishing/model";

interface UpdatesData {
  documents: PublishedDocument[];
  state: DeploymentState | null;
  request: { status: string; message?: string; _createdAt: string } | null;
}

const QUERY = `{
  "documents": ${DOCUMENTS_QUERY},
  "state": *[_id == $stateId][0],
  "request": *[_id == $requestId][0]{status, message, _createdAt}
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
  const [requestId, setRequestId] = useState("");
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
          requestId,
        });
        if (!disposed) {
          setData((previous) => ({
            ...next,
            request: next.request ?? (requestId ? (previous?.request ?? null) : null),
          }));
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
  }, [client, requestId, refresh]);

  const rebuild = useCallback(async () => {
    setSending(true);
    setError("");
    try {
      const request = await client.create({ _type: REQUEST_TYPE, status: "queued" });
      setData((previous) =>
        previous
          ? {
              ...previous,
              request: { status: "queued", _createdAt: request._createdAt },
            }
          : previous,
      );
      setRequestId(request._id);
    } catch {
      setError(
        "We couldn’t request a rebuild. You need permission to publish content. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }, [client]);

  const state = data?.state;
  const active = state?.active;
  const expired = active ? buildExpired(active) : false;
  const delayed =
    data?.request?.status === "queued" &&
    Date.now() - Date.parse(data.request._createdAt) > 120_000;
  const waiting = data?.request?.status === "queued" && !delayed;
  const stalled = Boolean(waiting && requestId && data && !active);
  const busy = Boolean(active && !expired) || waiting || sending;
  const baseline = state?.completedSnapshot ?? [];
  const current = data?.documents ?? [];
  const pending = pendingChanges(baseline, current);
  const inBuild = active && !expired ? pendingChanges(baseline, active.snapshot) : [];
  const nextBuild = active && !expired ? pendingChanges(active.snapshot, current) : [];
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
              tone={
                error || expired || (state?.lastBuild?.status === "failed" && !active)
                  ? "caution"
                  : busy
                    ? "primary"
                    : "positive"
              }
            >
              <Stack gap={4}>
                {!data ? (
                  <Flex gap={3} align="center">
                    <Spinner />
                    <Text>Checking for published changes…</Text>
                  </Flex>
                ) : active && !expired ? (
                  <Stack gap={3}>
                    <Flex gap={3} align="center">
                      <Spinner />
                      <Text weight="semibold">
                        {active.status === "finishing"
                          ? "Putting your updated website live…"
                          : "Rebuilding your website…"}
                      </Text>
                    </Flex>
                    <Text size={1}>
                      Your current website remains available. Anything published after this rebuild
                      started stays on the list for your next rebuild.
                    </Text>
                  </Stack>
                ) : waiting || sending ? (
                  <Text weight="semibold">Requesting your website rebuild…</Text>
                ) : expired ? (
                  <Text>
                    This rebuild is taking longer than expected. Your published changes are still
                    waiting. You can try rebuilding again.
                  </Text>
                ) : state?.lastBuild?.status === "failed" ? (
                  <Text>{state.lastBuild.message}</Text>
                ) : pending.length ? (
                  <Text weight="semibold">
                    {pending.length} published {pending.length === 1 ? "item is" : "items are"}{" "}
                    waiting for a rebuild.
                  </Text>
                ) : (
                  <Text weight="semibold">Your website is up to date.</Text>
                )}
                {state?.lastSuccessfulAt && (
                  <Text size={1}>
                    Last successful website rebuild: {dateLabel(state.lastSuccessfulAt)}
                  </Text>
                )}
                {error && (
                  <Text role="alert" size={1}>
                    {error}
                  </Text>
                )}
                {data?.request?.status === "skipped" && (
                  <Text size={1}>{data.request.message}</Text>
                )}
                {delayed && (
                  <Text size={1}>
                    The request hasn’t reached the publishing service yet. Please try again or
                    contact your website administrator.
                  </Text>
                )}
                {stalled && (
                  <Text size={1}>
                    Waiting for the publishing service. This can take a moment. You can leave this
                    panel open or return later.
                  </Text>
                )}
                <Flex gap={3} wrap="wrap">
                  <Button
                    text={
                      sending || waiting
                        ? "Requesting rebuild…"
                        : busy
                          ? "Rebuilding…"
                          : state?.lastBuild?.status === "failed" || expired
                            ? "Try rebuilding again"
                            : "Rebuild website"
                    }
                    tone="primary"
                    disabled={
                      !data ||
                      Boolean(error) ||
                      busy ||
                      !canPublish ||
                      (!pending.length && Boolean(state?.lastSuccessfulAt))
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
            title={active && !expired ? "Included in this rebuild" : "Published changes waiting"}
            changes={active && !expired ? inBuild : pending}
          />
          <ChangeList title="Waiting for the next rebuild" changes={nextBuild} />
          {data && !pending.length && !active && (
            <Text as="p" muted>
              No published changes are waiting. Publish an edit and it will appear here.
            </Text>
          )}
        </Stack>
      </Container>
    </Card>
  );
}
