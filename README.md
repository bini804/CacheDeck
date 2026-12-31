# CacheDeck

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Replay page replacements and compare three policies across ten cache sizes using the same request history.

![CacheDeck showing twelve requests with three FIFO slots, nine misses and a comparison of FIFO, LRU and optimal hit rates.](./preview.png)

**[Download app ZIP](https://github.com/bini804/CacheDeck/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. The sample runs immediately offline. Choose **Export JSON** to save the results.

## Try it

1. The sample trace `1 2 3 4 1 2 5 1 2 3 4 5` starts with three slots. Select request 4 to see page 1 evicted.
2. Increase the cache to four slots. FIFO misses rise from 9 to 10. This counterintuitive result is called Belady’s anomaly.
3. Select **OPT** at four slots. It incurs only 6 misses. Choose a value in the size table to replay a different capacity.
4. Try `a b a c` with two slots. FIFO removes a on the final request. LRU removes b because a was just used.

## How the simulator works

The cache starts empty and is fully associative. Each request has equal weight. A miss loads one page. A first reference always misses. The H and M cells record hits and misses, and the outline shows which slot was accessed.

- FIFO evicts the page loaded earliest.
- LRU evicts the page touched least recently.
- OPT uses a backward pass to find the next use of each page. It evicts the page whose next use is farthest away, including pages never reused. This offline lower bound needs the full trace.

Equal priorities favor the first slot. Each run takes O(n c) time and space for n requests and c slots, including snapshots. Enter up to 250 case-sensitive page IDs of 1–5 letters, digits, underscores or dashes. The simulation supports 1–10 slots and excludes dirty-page write costs and hardware timing.

## Test and extend

Run `node --test test.cjs` in this folder with Node.js 20 or newer. No packages are required. The eight tests exercise [engine.js](./engine.js) independently of the interface. See [app.js](./app.js) for rendering and interaction and [style.css](./style.css) for the responsive layout.

## Local walkthrough

![Animated walkthrough of CacheDeck showing miss comparison with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/CacheDeck.git
cd CacheDeck
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Request stream"] --> B["Cache simulations"]
    B --> C["Miss comparison"]
```

