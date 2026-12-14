import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Home from "./page";

test("menampilkan nama warung", () => {
  expect(renderToStaticMarkup(<Home />)).toContain(
    "<h1>Warung Bali Sangeh</h1>",
  );
});
