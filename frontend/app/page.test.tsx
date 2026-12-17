import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Home from "./page";

test("menampilkan status selama katalog dimuat", () => {
  expect(renderToStaticMarkup(<Home />)).toContain(
    '<p role="status">Memuat informasi warung…</p>',
  );
});
