#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Create the MCP server
const server = new Server(
  {
    name: "concert-finder",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools - this tells Claude what tools exist
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "search_concerts",
        description: "Search for upcoming concerts by artist name. Returns concert events within the next 30 days.",
        inputSchema: {
          type: "object",
          properties: {
            artist: {
              type: "string",
              description: "The name of the artist or band to search for",
            },
          },
          required: ["artist"],
        },
      },
    ],
  };
});

// Handle tool calls - this runs when Claude calls a tool
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "search_concerts") {
    const artist = request.params.arguments.artist;

    // For now, return hardcoded fake data
    const fakeEvents = [
      {
        name: `${artist} World Tour`,
        date: "2025-11-10",
        location: "Paris, France",
        ticketLink: "https://example.com/tickets/1",
      },
      {
        name: `${artist} Live`,
        date: "2025-11-15",
        location: "London, UK",
        ticketLink: "https://example.com/tickets/2",
      },
    ];

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(fakeEvents, null, 2),
        },
      ],
    };
  }

  throw new Error(`Unknown tool: ${request.params.name}`);
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Concert Finder MCP server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
