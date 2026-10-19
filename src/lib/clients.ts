import { sanityClient } from "./sanity";

interface ClientLogo {
  _id: string;
  name: string;
  logo: {
    alt: string | null;
    url: string;
    width: number;
    height: number;
  };
}

const CLIENTS_QUERY = `*[
  _type == "client" &&
  defined(name) &&
  defined(logo.asset->url) &&
  logo.asset->metadata.dimensions.width > 0 &&
  logo.asset->metadata.dimensions.height > 0
] | order(orderRank asc, lower(name) asc, _id asc) {
  _id,
  name,
  "logo": {
    "alt": logo.alt,
    "url": logo.asset->url,
    "width": logo.asset->metadata.dimensions.width,
    "height": logo.asset->metadata.dimensions.height
  }
}`;

export function getClients() {
  return sanityClient.fetch<ClientLogo[]>(CLIENTS_QUERY);
}
