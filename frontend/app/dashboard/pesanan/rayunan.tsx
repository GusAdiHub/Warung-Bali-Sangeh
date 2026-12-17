import { Trash2 } from "lucide-react";
import { currency, type Item, type Rayunan, variantOf } from "./model";

const sides = [
  "Nasi",
  "Aqua mini",
  "Sendok plastik",
  "Tisu",
  "Plecing kangkung",
  "Timun",
  "Tomat",
];

export function readVariant(fields: FormData, key: string): Rayunan {
  const value = (field: string) =>
    String(fields.get(field + key) ?? "").trim() || null;
  return {
    main: value("main") as Rayunan["main"],
    sides: fields.getAll("side" + key).map(String),
    sambal: value("sambal"),
    extra: value("extra"),
    notes: value("variantNotes"),
  };
}

type Props = {
  id: string;
  number: number;
  item?: Item;
  errors: Record<string, string>;
  remove: () => void;
};

export function VariantFields({ id, number, item, errors, remove }: Props) {
  const previous = item && variantOf(item);
  const selected = previous?.sides ?? sides;
  const options = [...new Set([...sides, ...selected])];
  function error(key: string) {
    return errors[key + id] && <small role="alert">{errors[key + id]}</small>;
  }
  const quantity = (
    <label>
      Jumlah paket
      <input
        name={"qty" + id}
        inputMode="numeric"
        defaultValue={item?.quantity ?? 1}
        required
      />
      {error("qty")}
    </label>
  );
  return (
    <fieldset className="variant">
      <legend>Varian {number}</legend>
      <button
        type="button"
        className="square"
        onClick={remove}
        aria-label={"Hapus varian " + number}
      >
        <Trash2 />
      </button>
      {item && !previous ? (
        <>
          <p>
            {item.name_snapshot} · {currency(item.unit_price_snapshot)} / paket
          </p>
          <p>
            Format lama. Untuk melengkapi komposisi, ganti item ini dengan
            varian baru.
          </p>
          {quantity}
        </>
      ) : (
        <>
          <div className="fields">
            <label>
              Nama varian
              <input
                required
                name={"name" + id}
                defaultValue={item?.name_snapshot}
                placeholder="Nama paket sesuai kesepakatan"
              />
              {error("name")}
            </label>
            <label>
              Olahan gurame
              <select name={"main" + id} defaultValue={previous?.main ?? ""}>
                <option value="">Belum dipilih</option>
                <option>Gurame</option>
                <option>Pepes gurame</option>
              </select>
            </label>
            <label>
              Sambal
              <input
                name={"sambal" + id}
                placeholder="Sesuai permintaan"
                defaultValue={previous?.sambal ?? ""}
              />
            </label>
            <label>
              Satu menu tambahan
              <input
                name={"extra" + id}
                placeholder="Misalnya udang"
                defaultValue={previous?.extra ?? ""}
              />
            </label>
          </div>
          <fieldset className="sides">
            <legend>Isi paket</legend>
            <div>
              {options.map((side) => (
                <label key={side}>
                  <input
                    type="checkbox"
                    name={"side" + id}
                    value={side}
                    defaultChecked={selected.includes(side)}
                  />
                  {side}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="fields">
            {quantity}
            <label>
              Harga per paket (Rp)
              <input
                name={"price" + id}
                defaultValue={item?.unit_price_snapshot ?? ""}
                inputMode="numeric"
                placeholder="Sesuai kesepakatan"
              />
              {error("price")}
            </label>
          </div>
          <label>
            Catatan varian
            <input
              name={"variantNotes" + id}
              defaultValue={previous?.notes ?? ""}
              placeholder="Penyesuaian khusus (opsional)"
            />
          </label>
        </>
      )}
    </fieldset>
  );
}

export function VariantDetails({ item }: { item: Item }) {
  const variant = variantOf(item);
  if (!variant) return null;
  return (
    <div className="variant-summary">
      <strong>
        {item.quantity} × {item.name_snapshot}
      </strong>
      <span>{currency(item.unit_price_snapshot)} / paket</span>
      <p>
        Olahan: {variant.main ?? "Belum dipilih"} · Sambal:{" "}
        {variant.sambal ?? "Tidak dicatat"}
      </p>
      <p>Tambahan: {variant.extra ?? "Belum dipilih"}</p>
      <p>Isi paket: {variant.sides.join(", ") || "Tidak ada pelengkap"}</p>
      {variant.notes && <p>Catatan: {variant.notes}</p>}
    </div>
  );
}
