import { api, type ShopFacts } from "./api";
import { useAsync } from "./useAsync";

/**
 * The shop's own numbers, read from the API.
 *
 * Every page that states a delivery price, a free-delivery threshold or a
 * return window reads them from here, because these are the same records the
 * checkout prices an order from. Typing a figure into copy is how a page ends up
 * promising something the till disagrees with.
 */
export const useShopFacts = () => useAsync<ShopFacts>((signal) => api.shopFacts(signal), []);
