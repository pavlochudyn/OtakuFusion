import { expect, it } from 'vitest';
import { officialServices } from './official-services';

const link = (url: string, type = 'STREAMING') => ({ url, type });

it('puts Crunchyroll and Netflix first and always uses https', () => {
  const services = officialServices([
    link('http://www.hulu.com/one-piece'),
    link('https://www.netflix.com/title/80107103'),
    link('http://www.crunchyroll.com/one-piece'),
  ]);
  expect(services.map((s) => [s.name, s.url])).toEqual([
    ['Crunchyroll', 'https://www.crunchyroll.com/one-piece'],
    ['Netflix', 'https://www.netflix.com/title/80107103'],
    ['Hulu', 'https://www.hulu.com/one-piece'],
  ]);
});

it('drops other sites, look-alike addresses and broken links', () => {
  expect(
    officialServices([
      link('https://netflix.com.example.org/title/1'),
      link('https://notcrunchyroll.com/a'),
      link('https://example.org/?u=netflix.com'),
      link('javascript:alert(1)//netflix.com'),
      link('not a link'),
      link('https://www.netflix.com/title/1', 'INFO'),
      null,
    ])
  ).toEqual([]);
  expect(officialServices(null)).toEqual([]);
});

it('shows each service once', () => {
  expect(
    officialServices([
      link('https://www.crunchyroll.com/sub'),
      link('https://www.crunchyroll.com/dub'),
    ])
  ).toHaveLength(1);
});
