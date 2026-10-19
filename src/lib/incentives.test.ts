import { expect, test } from "vite-plus/test";
import { renderIncentivesBody, type IncentivesPageContent } from "./incentives";
import { navigationHref, siteHref } from "./homepage";

function body(href: string): IncentivesPageContent["body"] {
  return [
    {
      _type: "block",
      _key: "paragraph",
      style: "normal",
      markDefs: [{ _type: "link", _key: "contact", href }],
      children: [
        { _type: "span", _key: "text", text: "Film & TV <production> ", marks: ["strong", "em"] },
        { _type: "span", _key: "link", text: "contact us", marks: ["contact"] },
      ],
    },
  ];
}

test("preserves emphasis, escapes text, and keeps the contact link on the new site", () => {
  const html = renderIncentivesBody(body("https://rockproductionsmalta.com/contactrock.html"));
  expect(html).toContain("<strong>");
  expect(html).toContain("<em>");
  expect(html).toContain("Film &amp; TV &lt;production&gt;");
  expect(html).toContain('<a href="/#contact">contact us</a>');
});

test.each(["javascript:alert(1)", "data:text/html,unsafe", "https://invalid host"])(
  "omits unsafe or invalid rich text links: %s",
  (href) => {
    const html = renderIncentivesBody(body(href));
    expect(html).not.toContain("<a ");
    expect(html).toContain("contact us");
  },
);

test("escapes link attributes", () => {
  expect(renderIncentivesBody(body('https://example.com/?q=" onclick="alert(1)'))).toContain(
    'href="https://example.com/?q=&quot; onclick=&quot;alert(1)"',
  );
});

test("resolves Incentives menu entries and original URLs to the local page", () => {
  expect(
    navigationHref({
      label: "Incentives",
      destinationType: "page",
      page: "incentives",
      section: null,
      externalUrl: null,
    }),
  ).toBe("/incentives/");
  expect(siteHref("https://www.rockproductionsmalta.com/incentives.html?from=home#main")).toBe(
    "/incentives/?from=home#main",
  );
  expect(siteHref("https://example.com/incentives.html")).toBe(
    "https://example.com/incentives.html",
  );
});
