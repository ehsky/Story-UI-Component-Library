# Story UI Component Library

Turn ideas into Salesforce Proof of Concepts that feel real.

Story UI is a lightweight library of Lightning Web Components designed to help you demo realistic tables and hierarchies fast, with minimal setup and no production baggage. It is built for moments where you need to _show_ an idea, not fully build it.

This repository intentionally optimizes for speed, clarity, and approachability over completeness or robustness.

---

## Why this repository exists

In discovery sessions, workshops, and pre-sales, teams often need to answer questions like:

What would this look like for users?  
How does the data shape behave?  
Can we explore hierarchy, grouping, or volume without committing to a full model?

Story UI exists to make those conversations concrete early, using Salesforce-native UI components and simple, disposable data. It allows teams to move quickly from abstract ideas to something people can react to on screen.

This is not a shortcut to production. It is a shortcut to understanding.

---

## Who this is for

Story UI is intended for Salesforce developers, architects, consultants, and internal product or innovation teams who regularly work with early-stage ideas.

Typical users are comfortable with Lightning App Builder and basic LWC concepts, but do not want to spend time creating objects, writing Apex, or wiring up real integrations just to validate an idea.

The components are expected to be used in demo orgs, sandboxes, and short-lived Proof of Concept environments.

---

## What this is not

Story UI is deliberately not positioned as a production framework.

It is not a UI builder platform, not a replacement for SLDS or Figma, and not a foundation for long-term applications. It does not aim to solve security, governance, or persistence. Those concerns belong in real implementations, not in early PoC tooling.

If you are building something that will go live, this library is likely the wrong tool.

---

## What you can do with it

Story UI lets you create realistic page views quickly.

You can demo flat list views and hierarchical data structures without creating custom objects or loading data. You can paste CSV data directly during a workshop, tweak it live, and immediately see how changes affect the UI. Because the components are built on Lightning base components, the result feels native and familiar to Salesforce users.

The goal is to support exploration and discussion, not to lock you into design decisions too early.

---

## Current components

The library currently includes two components.

Story Data Table renders flat, list-style data using `lightning-datatable`. It is well suited for realistic list views, summaries, and simple datasets.

Story Tree Grid renders hierarchical, parent-child data using `lightning-tree-grid`. It is useful for visualizing structures such as organizations, grouped products, or nested relationships.

Both components follow the same configuration patterns and design principles.

---

## How configuration works

Each Story component supports two modes.

Admin mode is used by the builder. This is where configuration happens, data is pasted, and the component is adjusted. User mode is read-only and represents what you show to stakeholders during a demo.

All configuration is passed through a single `config` input. The library intentionally avoids exposing many individual public properties. This keeps setup predictable and reduces cognitive load when switching between components.

---

## Data input: CSV and Models API

Story UI supports two pluggable data providers: **CSV** (default) and **Models API** (optional).

### CSV (default)

CSV is the primary data source because it provides the fastest path from idea to screen. Inline CSV requires no org setup, no metadata, and no backend logic. It works well in workshops, is easy to explain, and encourages experimentation.

A typical CSV configuration looks like this:

```json
{
  "source": {
    "type": "csv",
    "csv": {
      "data": "id,name,status\n1,Acme,Active\n2,Globex,Inactive",
      "hasHeader": true,
      "delimiter": ","
    }
  }
}
```

### Models API (optional)

For orgs with **Einstein Generative AI and Data 360** enabled, Story UI supports AI-generated mock data via Salesforce's Models API. This allows you to generate realistic data without manually crafting CSV.

A typical Models API configuration looks like this:

```json
{
  "source": {
    "type": "modelApi",
    "modelApi": {
      "prompt": "Generate realistic customer records with names, email addresses, and account statuses.",
      "rowCount": 100
    }
  }
}
```

#### How Models API works

1. You provide a prompt describing the data you want
2. Story UI calls Salesforce's Models API to generate CSV from your prompt
3. The generated CSV is parsed and displayed in the component
4. If Models API is unavailable, you get a clear error message with fallback guidance

#### Graceful degradation

If your org doesn't have Models API enabled, the feature gracefully degrades:
- CSV data sources continue to work normally
- Models API option appears in the admin UI but shows a clear error when used
- No deployment errors or missing dependencies

This means you can safely deploy Story UI to any org, and team members can use CSV while others take advantage of Models API where available.
