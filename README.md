# Accessories Recommendation System (MVP)

Flask backend + React frontend for wardrobe-aware accessory recommendations.

## Setup (local)

Backend: 


## Dataset

Source:  Kaggle Fashion Product Images (~44k items)  
Used:  ~7,000 balanced samples (dresses + accessories)  
Split: 70% train / 15% val / 15% test

Models: 
- Accessory category classifier (ResNet18) — Val Acc ~91%
- Compatibility reranker (MLP) — trained on pseudo pairs
- CLIP embeddings (ViT-B/32) for retrieval
