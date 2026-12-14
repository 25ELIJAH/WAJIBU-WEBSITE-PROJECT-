/**
 * The London photograph at the top of each inner page. All are from Wikimedia Commons and need the credit
 * shown on /credits. To use your own photo instead, replace the file and remove its `credit`.
 */
const commons = "https://commons.wikimedia.org/wiki/File:";
const bySa3 = { name: "CC BY-SA 3.0", href: "https://creativecommons.org/licenses/by-sa/3.0/" };
const bySa4 = { name: "CC BY-SA 4.0", href: "https://creativecommons.org/licenses/by-sa/4.0/" };

export const PHOTOS = {
  buckingham: {
    src: "/images/london/buckingham-palace.jpg",
    view: "50% 55%",
    title: "Buckingham Palace",
    credit: { author: "Diliff", licence: bySa3, source: commons + "Buckingham_Palace,_London_-_April_2009.jpg" },
  },
  skyline: {
    src: "/images/london/city-skyline.jpg",
    view: "50% 50%",
    title: "City of London skyline",
    credit: { author: "Diliff", licence: bySa3, source: commons + "City_of_London_skyline_from_London_City_Hall_-_Oct_2008.jpg" },
  },
  towerBridge: {
    src: "/images/london/tower-bridge.jpg",
    view: "50% 55%",
    title: "Tower Bridge",
    credit: { author: "Colin", licence: bySa4, source: commons + "Tower_Bridge_from_the_Shard_London_Bridge._Evening_2019-09-22.jpg" },
  },
  stPauls: {
    src: "/images/london/st-pauls.jpg",
    view: "50% 45%",
    title: "St Paul’s Cathedral and Blackfriars Bridge",
    credit: { author: "Ввласенко", licence: bySa3, source: commons + "St_Paul%27s_Cathedral,_City_of_London_and_Blackfriars_Bridge_from_the_Thames._London.jpg" },
  },
  westminster: {
    src: "/images/london/westminster.jpg",
    view: "50% 45%",
    title: "Palace of Westminster",
    credit: { author: "Dietmar Rabich", licence: bySa4, source: commons + "London,_Palace_of_Westminster_--_2016_--_4800.jpg" },
  },
};

export type PhotoName = keyof typeof PHOTOS;
