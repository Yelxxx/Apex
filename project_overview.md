# Apex — Project Overview

## 1. Concept
**Apex** is a daily rarity-based trivia web game inspired by *Krillion*, flipped from an underwater dive into an **upward ascent**. Instead of sinking deeper into the ocean, players climb from ground level through familiar landmarks and into space as their answers get rarer, more obscure, or more accurate.

- **Core Loop:** Answer a set of daily prompts (e.g., 5–7 rounds), earn altitude based on answer validity and rarity, track streaks, and copy a shareable emoji/altitude summary.
- **Signature Twist:** A visual altitude ladder that transitions seamlessly across real-world and cosmic tiers—house → statue/monument → skyscraper → clouds/stratosphere → orbit and planets.

## 2. Altitude Ladder (UI Progression)
| Tier | Altitude Range | Visual Landmarks |
| :--- | :--- | :--- |
| **Ground** | 0–100m | Bahay, bakuran, neighborhood rooftops |
| **Monuments** | 100–500m | Statues, towers, historic landmarks |
| **Skyline** | 500m–2km | High-rises, skyscrapers, observation decks |
| **Atmosphere** | 2km–50km | Cumulus clouds, weather balloons, stratosphere |
| **Cosmos** | 50km+ | Low Earth orbit, satellites, moon, planets |

## 3. Proposed MVP Scope
- **Frontend:** Single-file prototype or React/Next.js app featuring an animated vertical altitude meter, prompt cards, input/normalization feedback, and share card generator.
- **Scoring & Rarity (Day 1):** Hybrid approach using curated answer lists/tiers plus optional LLM-assisted validation and fuzzy matching before real crowd-rarity metrics are available.
- **Persistence:** `localStorage` for offline/instant play; optional backend database later for daily prompt scheduling, archive access, and friend leaderboards.

## 4. Key Risks & Open Questions
- **Cold-start rarity:** Without live player volume, rarity scores need transparent rules so players do not feel cheated.
- **Answer exploits & moderation:** Spelling variants, aliases, and prompt injection/abuse need normalization and rate limits.
- **Hosting & scope creep:** Keep v1 strictly focused on the daily loop before adding accounts, ads, or multiplayer.