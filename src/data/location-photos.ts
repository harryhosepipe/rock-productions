import type { ImageMetadata } from "astro";
import streets from "../assets/images/journal/streets.png";
import beach from "../assets/images/journal/beach.png";
import road from "../assets/images/journal/road.png";

const images = import.meta.glob<ImageMetadata>("../assets/images/journal/locations/*", {
  eager: true,
  import: "default",
});
const photo = (name: string) => images[`../assets/images/journal/locations/${name}`]!;
export const locationPhotos = [
  {
    image: beach,
    title: "Comino",
    type: "BEACHES & COASTLINES",
    alt: "Clear turquoise water and a sheltered beach on Comino.",
  },
  {
    image: streets,
    title: "Limestone courtyards",
    type: "HISTORICAL SETTINGS",
    alt: "A tree-lined courtyard framed by warm limestone facades.",
  },
  {
    image: photo("St-Georges-Square-Valletta.jpg"),
    title: "St George’s Square",
    type: "VALLETTA",
    alt: "St George’s Square and its historic architecture in Valletta.",
  },
  {
    image: photo("impressive-mgarr-ix-xini-Malta-Landscape-Photography1.jpg"),
    title: "Mġarr ix-Xini",
    type: "GOZO",
    alt: "The sheltered inlet at Mġarr ix-Xini, surrounded by rocky hills.",
  },
  {
    image: photo("City-Gate-Valletta-1.jpg"),
    title: "City Gate",
    type: "CONTEMPORARY ARCHITECTURE",
    alt: "Contemporary limestone architecture at Valletta’s City Gate.",
  },
  {
    image: photo("Palazzo-Parisio-11.jpg"),
    title: "Palazzo Parisio",
    type: "PALACES & INTERIORS",
    alt: "The ornate interior of Palazzo Parisio.",
  },
  {
    image: photo("St.-Peters-Pool-2.jpg"),
    title: "St Peter’s Pool",
    type: "NATURAL COASTLINES",
    alt: "The curved limestone shoreline and blue water of St Peter’s Pool.",
  },
  {
    image: photo("Barrakka-Gardens-Folly.jpg"),
    title: "Barrakka Gardens",
    type: "GARDENS & LANDMARKS",
    alt: "Classical garden architecture at Barrakka Gardens.",
  },
  {
    image: road,
    title: "The open road",
    type: "COUNTRYSIDE",
    alt: "A winding road through the Maltese countryside.",
  },
  {
    image: photo("three-cities-malta-birgu-isla-vittoriosa.jpg"),
    title: "The Three Cities",
    type: "HARBOUR SETTINGS",
    alt: "Historic waterfront buildings around Malta’s Three Cities.",
  },
  {
    image: photo("blue-hole-Malta-Landscape-Photography.jpg"),
    title: "The Blue Hole",
    type: "GOZO",
    alt: "The Blue Hole’s natural rock formation and sea pool in Gozo.",
  },
  {
    image: photo("Mdina-Narrow-Streets.jpg"),
    title: "Mdina",
    type: "TIMELESS STREETS",
    alt: "A narrow street between the limestone walls of Mdina.",
  },
  {
    image: photo("Popeye-Village-side-view.jpg"),
    title: "Popeye Village",
    type: "COASTAL CHARACTER",
    alt: "Colourful wooden buildings of Popeye Village beside the bay.",
  },
  {
    image: photo("Clay-hills.jpeg"),
    title: "Clay hills",
    type: "NATURAL LANDSCAPES",
    alt: "Sculpted clay hills along Malta’s rugged coastline.",
  },
  {
    image: photo("Valletta-harbour.jpeg"),
    title: "Valletta harbour",
    type: "WATERFRONTS",
    alt: "Valletta’s harbour, with boats and historic waterfront architecture.",
  },
];
