import { isCategory, type Category } from "./categories";

/** The filters of /resources. They live in the URL, so a search can be shared and the back button works. */
export interface ResourceQuery {
  q: string;
  category: Category | "";
  free: boolean;
  sort: "date" | "seats";
  page: number;
}

type SearchParams = Record<string, string | string[] | undefined>;

export function parseResourceQuery(params: SearchParams): ResourceQuery {
  const text = (key: string) => [params[key]].flat()[0]?.trim() ?? "";
  const page = Number(text("page"));
  const category = text("category");
  return {
    q: text("q"),
    category: isCategory(category) ? category : "",
    free: text("free") === "1",
    sort: text("sort") === "seats" ? "seats" : "date",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function resourcesUrl({ q, category, free, sort, page }: ResourceQuery): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (free) params.set("free", "1");
  if (sort === "seats") params.set("sort", "seats");
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/resources?${query}` : "/resources";
}
