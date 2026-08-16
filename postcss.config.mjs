import utopia from "postcss-utopia";

export default {
  plugins: [
    utopia({
      minWidth: 400,
      maxWidth: 1440,
    }),
  ],
};
