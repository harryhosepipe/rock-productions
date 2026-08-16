import utopia from "postcss-utopia";

export const utopiaConfig = {
  minWidth: 400,
  maxWidth: 1440,
};

export default {
  plugins: [utopia(utopiaConfig)],
};
