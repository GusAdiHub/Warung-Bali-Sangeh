import { useEffect, useState, type ReactNode } from "react";

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function read<T>(
  request: Promise<{
    data?: T;
    error?: { detail: string };
    response: Response;
  }>,
): Promise<T> {
  const { data, error, response } = await request;
  if (response.status === 401) window.location.reload();
  if (!data || error)
    throw new RequestError(
      error?.detail ?? "Layanan belum tersedia.",
      response.status,
    );
  return data;
}

// Pemanggil memasang key sesuai parameter agar respons lama tidak mengganti hasil baru.
export function Resource<T>({
  load,
  children,
}: {
  load: (signal: AbortSignal) => Promise<T>;
  children: (data: T) => ReactNode;
}) {
  const [fetchData] = useState(() => load);
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setData(value);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(
            err instanceof RequestError
              ? err.message
              : "Tidak dapat memuat data. Periksa koneksi.",
          );
      });
    return () => controller.abort();
  }, [retry, fetchData]);
  if (error)
    return (
      <div role="alert" className="feedback">
        {error}
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setError("");
            setRetry(retry + 1);
          }}
        >
          Coba lagi
        </button>
      </div>
    );
  if (data === undefined)
    return (
      <p role="status" className="feedback">
        Memuat data…
      </p>
    );
  return children(data);
}
