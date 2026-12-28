import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const cryptoApi = createApi({
  reducerPath: "cryptoApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api" }),
  endpoints: (builder) => ({
    getCryptos: builder.query({
      query: (count) => ({ url: "market", params: { type: "coins", count } }),
    }),
    getCryptoDetails: builder.query({
      query: (id) => ({ url: "market", params: { type: "coin", id } }),
    }),
    getCryptoHistory: builder.query({
      query: ({ coinId, timePeriod }) => ({
        url: "market",
        params: { type: "history", id: coinId, period: timePeriod },
      }),
    }),
    getExchanges: builder.query({
      query: (id) => ({ url: "market", params: { type: "exchanges", id } }),
    }),
  }),
});

export const {
  useGetCryptosQuery,
  useGetCryptoDetailsQuery,
  useGetCryptoHistoryQuery,
  useGetExchangesQuery,
} = cryptoApi;
