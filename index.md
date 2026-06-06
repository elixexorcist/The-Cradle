---
layout: default
title: Home
---

<div class="hero">
  <h1>{{ site.title }}</h1>
  <p class="hero-tagline">{{ site.description }}</p>
  {% if site.discord_url != "" %}
  <a class="btn btn-discord" href="{{ site.discord_url }}" target="_blank" rel="noopener">Join Discord</a>
  {% endif %}
</div>

<section class="home-grid">
  {% for section in site.data.navigation.sections %}
  <a class="home-card" href="{{ section.url | relative_url }}">
    <h2>{{ section.title }}</h2>
    <p>{{ section.description }}</p>
    <span class="home-card-count">{{ site[section.collection] | size }} entries</span>
  </a>
  {% endfor %}
</section>

<section class="home-getting-started">
  <h2>Adding Content</h2>
  <p>
    Copy a template from the <code>_templates/</code> folder into the matching collection folder,
    rename it, fill in the front matter, and write your content in Markdown.
  </p>
  <ul class="template-links">
    <li><code>_lore/</code> — world lore, history, factions, locations</li>
    <li><code>_items/</code> — homebrew magic items and equipment</li>
    <li><code>_classes/</code> — homebrew player classes</li>
    <li><code>_subclasses/</code> — homebrew subclasses</li>
  </ul>
</section>
