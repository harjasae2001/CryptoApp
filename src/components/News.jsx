import React, { useState } from "react";
import { Button, Select, Spin } from "antd";
import { ArrowUpOutlined } from "@ant-design/icons";
import moment from "moment";
import { useGetCryptoNewsQuery } from "../services/cryptoNewsApi";
import { useGetCryptosQuery } from "../services/cryptoApi";

const defaultCategory = "Cryptocurrency";
const popularCoins = ["Bitcoin", "Ethereum", "Solana", "XRP", "BNB", "Dogecoin"];

function Story({ article }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <a className="news-story" href={article.url} target="_blank" rel="noopener noreferrer">
      <div className="news-byline">
        <strong>{article.source}</strong>
        <time dateTime={new Date(article.published).toISOString()}>
          {moment(article.published).fromNow()}
        </time>
      </div>
      <div className="news-lead">
        <h3>{article.title}</h3>
        {article.image && !imageFailed && (
          <img src={article.image} alt="" loading="lazy" referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)} />
        )}
      </div>
      {article.summary && <p>{article.summary}</p>}
      <span className="news-read">Read article <ArrowUpOutlined rotate={45} aria-hidden="true" /></span>
    </a>
  );
}

export default function News({ simplified = false }) {
  const [newsCategory, setNewsCategory] = useState(defaultCategory);
  const { currentData, isError, isFetching, refetch } = useGetCryptoNewsQuery(
    { newsCategory, count: simplified ? 6 : 12 },
    { refetchOnMountOrArgChange: 300 }
  );
  const { data } = useGetCryptosQuery(100, { skip: simplified });
  const names = data?.data?.coins?.map((coin) => coin.name) || popularCoins;
  const categories = [...new Set([defaultCategory, ...names])];
  const articles = currentData?.articles || [];

  return (
    <section aria-label="Crypto news" className="news-section">
      {!simplified && (
        <div className="news-header">
          <h1>Crypto news</h1>
          <Select
            showSearch
            aria-label="Filter news by cryptocurrency"
            className="select-news"
            value={newsCategory}
            optionFilterProp="label"
            onChange={setNewsCategory}
            options={categories.map((name) => ({
              value: name, label: name === defaultCategory ? "All cryptocurrencies" : name,
            }))}
          />
        </div>
      )}
      {isFetching && !currentData ? (
        <div role="status" className="news-status"><Spin /> Loading news…</div>
      ) : isError ? (
        <div role="status" className="news-status">
          News is temporarily unavailable.
          <Button onClick={refetch} loading={isFetching}>Try again</Button>
        </div>
      ) : articles.length ? (
        <div className="news-grid">
          {articles.map((article) => <Story key={article.url} article={article} />)}
        </div>
      ) : (
        <p role="status">No recent stories for {newsCategory}. Try another category.</p>
      )}
      <p className="news-credit">
        Headlines via <a href="https://cryptocurrency.cv/" target="_blank" rel="noreferrer">Free Crypto News</a>
      </p>
    </section>
  );
}
