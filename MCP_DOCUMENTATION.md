# MCP Concert Finder - Complete Documentation

## Table of Contents
1. [Introduction to MCP](#introduction-to-mcp)
2. [Architecture Overview](#architecture-overview)
3. [What We Built](#what-we-built)
4. [Step-by-Step Implementation](#step-by-step-implementation)
5. [Code Deep Dive](#code-deep-dive)
6. [How It All Works Together](#how-it-all-works-together)
7. [Testing & Verification](#testing--verification)
8. [Next Steps](#next-steps)

---

## Introduction to MCP

### What is MCP?

**MCP (Model Context Protocol)** is a standardized protocol created by Anthropic that allows AI assistants like Claude to interact with external tools and data sources.

### The Problem MCP Solves

- **Before MCP**: Claude only knows information from its training data (up to January 2025)
- **With MCP**: Claude can access real-time data, APIs, databases, and custom tools

### Real-World Analogy

Think of MCP like a restaurant:
- **Claude (Customer)**: Wants information but can't get it directly
- **MCP Server (Waiter)**: Takes Claude's request and gets the data
- **External API (Kitchen)**: Has the actual data (concert information)

---

## Architecture Overview

### The Complete Flow

```
User asks: "Are there Coldplay concerts?"
           ↓
Claude Desktop App (recognizes it needs concert data)
           ↓
Calls MCP Tool: search_concerts("Coldplay")
           ↓
Your MCP Server (Node.js) receives the request
           ↓
[Currently] Returns hardcoded data
[Future] Will fetch from Concert API (Ticketmaster, Bandsintown, etc.)
           ↓
Returns data to Claude
           ↓
Claude formats and presents results to user
```

### Key Components

1. **Claude Desktop App**
   - The client that connects to your MCP server
   - Automatically detects available tools
   - Decides when to use which tool

2. **MCP Server (Your Code)**
   - Runs locally on your machine
   - Exposes tools that Claude can call
   - Handles the business logic

3. **Configuration File**
   - `claude_desktop_config.json`
   - Tells Claude Desktop where to find your MCP server

---

## What We Built

### Project Structure

```
mcp-for-claude-chat/
├── index.js                    # Main MCP server code
├── package.json                # Node.js project configuration
├── context.md                  # Future: Instructions for Claude
├── node_modules/               # Dependencies
└── MCP_DOCUMENTATION.md        # This file
```

### Files Overview

#### 1. `package.json`
- Defines the Node.js project
- Lists dependencies (@modelcontextprotocol/sdk)
- Configures the project as an ES module
- Defines scripts to run the server

#### 2. `index.js`
- The MCP server implementation
- Defines available tools
- Handles tool execution
- Returns data to Claude

#### 3. `claude_desktop_config.json`
- Located at: `%APPDATA%\Claude\claude_desktop_config.json`
- Configuration for Claude Desktop
- Points to your MCP server

---

## Step-by-Step Implementation

### Step 1: Initialize Node.js Project

**Command:**
```bash
npm init -y
```

**What it does:**
- Creates `package.json` file
- Sets up basic project metadata

**Why we need it:**
- Every Node.js project needs a package.json
- It tracks dependencies and project configuration

---

### Step 2: Install MCP SDK

**Command:**
```bash
npm install @modelcontextprotocol/sdk
```

**What it does:**
- Downloads the official MCP SDK library
- Adds it to node_modules folder
- Updates package.json dependencies

**Why we need it:**
- Provides the `Server` class to create MCP servers
- Handles MCP protocol communication
- Manages tool definitions and execution

---

### Step 3: Create MCP Server Code

**File:** `index.js`

The server code has 4 main sections:

#### Section 1: Imports
```javascript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
```

**What it does:**
- Imports the MCP SDK components
- `Server`: Main class to create MCP server
- `StdioServerTransport`: Communication layer (stdin/stdout)
- Schemas: Define request/response formats

---

#### Section 2: Server Initialization
```javascript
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
```

**What it does:**
- Creates a new MCP server instance
- Names it "concert-finder"
- Declares it has "tools" capability

**Why:**
- Every MCP server needs a name and version
- Capabilities tell Claude what the server can do

---

#### Section 3: Tool Definition (ListTools Handler)
```javascript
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
```

**What it does:**
- Responds to "List Tools" requests from Claude
- Defines ONE tool: `search_concerts`
- Specifies what parameters it needs (artist name)

**This is how Claude learns about your tools:**
1. Claude connects to your server
2. Claude asks: "What tools do you have?"
3. Your server responds with this list
4. Claude now knows it can call `search_concerts`

**The Description is Critical:**
- Claude uses the description to decide WHEN to use the tool
- A good description = Claude uses it at the right time
- A bad description = Claude might not use it at all

---

#### Section 4: Tool Execution (CallTool Handler)
```javascript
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
```

**What it does:**
- Handles actual tool execution
- Receives the artist name from Claude
- Creates fake concert data (for now)
- Returns the data to Claude

**The Flow:**
1. User asks: "Coldplay concerts?"
2. Claude calls: `search_concerts("Coldplay")`
3. Your server receives: `request.params.arguments.artist = "Coldplay"`
4. Creates fake events with "Coldplay" in the name
5. Returns JSON data to Claude
6. Claude presents it to the user

---

#### Section 5: Server Startup
```javascript
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Concert Finder MCP server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
```

**What it does:**
- Creates a communication transport (stdio = standard input/output)
- Connects the server to the transport
- Starts listening for requests

**Why stdio?**
- Claude Desktop launches your server as a subprocess
- Communication happens via stdin/stdout
- It's the standard way MCP servers communicate

---

### Step 4: Configure package.json

**Key additions:**
```json
{
  "type": "module",
  "bin": {
    "concert-finder": "./index.js"
  },
  "scripts": {
    "start": "node index.js"
  }
}
```

**What each does:**

- **`"type": "module"`**
  - Enables ES6 import syntax
  - Allows us to use `import` instead of `require()`

- **`"bin"`**
  - Makes the server executable
  - Allows running it as a command

- **`"scripts"`**
  - Defines shortcuts
  - `npm start` runs the server

---

### Step 5: Configure Claude Desktop

**File:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "concert-finder": {
      "command": "node",
      "args": [
        "C:\\Users\\achra\\Desktop\\My-projects\\mcp-for-claude-chat\\index.js"
      ]
    }
  }
}
```

**What it does:**
- Tells Claude Desktop about your MCP server
- Specifies how to launch it (`node index.js`)
- Provides the full path to your server

**When Claude Desktop starts:**
1. Reads this config file
2. Launches your server: `node C:\Users\...\index.js`
3. Connects to it via stdin/stdout
4. Requests the list of tools
5. Now ready to use your tools!

---

## Code Deep Dive

### Understanding the Request-Response Flow

#### 1. ListTools Request
```javascript
Claude Desktop → Your Server: "What tools do you have?"

Your Server responds:
{
  "tools": [
    {
      "name": "search_concerts",
      "description": "...",
      "inputSchema": {...}
    }
  ]
}
```

#### 2. CallTool Request
```javascript
Claude → Your Server: {
  "method": "tools/call",
  "params": {
    "name": "search_concerts",
    "arguments": {
      "artist": "Coldplay"
    }
  }
}

Your Server responds:
{
  "content": [
    {
      "type": "text",
      "text": "[{concert data}, {concert data}]"
    }
  ]
}
```

### Understanding inputSchema

The `inputSchema` uses JSON Schema format:

```javascript
inputSchema: {
  type: "object",           // Tool expects an object with properties
  properties: {
    artist: {
      type: "string",        // The "artist" property must be a string
      description: "..."     // Help text for Claude
    }
  },
  required: ["artist"]       // "artist" is mandatory
}
```

**Why this matters:**
- Claude validates inputs before calling your tool
- If user doesn't provide an artist name, Claude will ask for it
- Type safety: ensures you get a string, not a number or object

### Understanding the Response Format

MCP responses must follow this structure:

```javascript
{
  content: [
    {
      type: "text",      // Can be "text", "image", "resource"
      text: "..."        // The actual data
    }
  ]
}
```

**Currently we return:**
- JSON string of concert data
- Claude parses and formats it

**Future options:**
- Formatted text/markdown
- Multiple content blocks
- Images (concert posters)
- Links to resources

---

## How It All Works Together

### Startup Sequence

```
1. User opens Claude Desktop
          ↓
2. Claude reads claude_desktop_config.json
          ↓
3. Claude launches: node C:\...\index.js
          ↓
4. Your MCP server starts, connects via stdio
          ↓
5. Claude sends: "ListTools" request
          ↓
6. Your server responds with tool definitions
          ↓
7. Claude now knows about search_concerts tool
          ↓
8. Ready! Waiting for user to ask about concerts
```

### Execution Sequence

```
1. User: "Are there Coldplay concerts?"
          ↓
2. Claude analyzes the question
          ↓
3. Claude thinks: "I should use search_concerts tool"
          ↓
4. Claude sends CallTool request:
   {name: "search_concerts", arguments: {artist: "Coldplay"}}
          ↓
5. Your server receives the request
          ↓
6. Extracts artist name: "Coldplay"
          ↓
7. Creates fake event data with "Coldplay"
          ↓
8. Returns JSON data to Claude
          ↓
9. Claude formats the data nicely
          ↓
10. User sees: "Coldplay World Tour | 2025-11-10 | Paris, France"
```

### Communication Protocol

**Transport Layer: stdio**
- Claude Desktop launches your server as a child process
- Communication happens via standard input/output
- Think of it like a pipe between two programs

```
Claude Desktop Process
        ↓ (writes to stdin)
Your MCP Server Process
        ↓ (writes to stdout)
Claude Desktop Process
```

**Message Format: JSON-RPC**
- Every message is JSON
- Follows JSON-RPC 2.0 specification
- Request → Response pattern

---

## Testing & Verification

### How to Know It's Working

#### 1. Check Developer Settings
- Open Claude Desktop
- Settings → Developer
- Should see "concert-finder" listed

#### 2. Visual Indicators
- Look for hammer icon 🔨 in Claude Desktop
- Indicates MCP tools are available

#### 3. Ask Claude Directly
```
User: "What tools do you have?"
Claude: "I have access to a search_concerts tool..."
```

#### 4. Test the Tool
```
User: "Search for Taylor Swift concerts"
Claude: [Uses the tool, shows fake data]
```

### Expected Output

When working correctly, Claude will show something like:

```
Taylor Swift World Tour | 2025-11-10 | Paris, France | https://example.com/tickets/1
Taylor Swift Live | 2025-11-15 | London, UK | https://example.com/tickets/2
```

### Common Issues & Solutions

#### Issue: Server not showing in Claude Desktop
**Solution:**
- Completely close Claude Desktop (check system tray)
- Verify config file path: `%APPDATA%\Claude\claude_desktop_config.json`
- Check JSON syntax (no trailing commas)
- Restart Claude Desktop

#### Issue: Tool not being called
**Solution:**
- Check tool description - make it clear when to use it
- Try asking explicitly: "Use the search_concerts tool for Coldplay"
- Verify the tool is listed in Developer settings

#### Issue: Server crashes
**Solution:**
- Check Claude Desktop logs
- Add error handling to your code
- Test server manually: `node index.js` (should not crash immediately)

---

## Next Steps

### Stage 2: Add Real API Integration

**Goal:** Replace fake data with real concert information

**Steps:**
1. Choose a concert API:
   - Ticketmaster API (popular, comprehensive)
   - Bandsintown API (artist-focused)
   - Songkick API (alternative)

2. Get API key (sign up for free tier)

3. Install HTTP client:
   ```bash
   npm install axios
   ```

4. Modify the CallTool handler:
   ```javascript
   // Instead of fake data:
   const response = await axios.get(`https://api.example.com/concerts?artist=${artist}`);
   const realEvents = response.data;
   return { content: [{ type: "text", text: JSON.stringify(realEvents) }] };
   ```

### Stage 3: Add context.md as MCP Resource

**Goal:** Give Claude instructions on how to format results

**Implementation:**
```javascript
// Add to server capabilities
capabilities: {
  tools: {},
  resources: {}
}

// Add resource handler
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "file:///context.md",
        name: "Concert Formatting Instructions",
        mimeType: "text/markdown"
      }
    ]
  };
});

// Add resource read handler
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri === "file:///context.md") {
    const content = fs.readFileSync("./context.md", "utf-8");
    return {
      contents: [
        {
          uri: request.params.uri,
          mimeType: "text/markdown",
          text: content
        }
      ]
    };
  }
});
```

**Result:**
- Claude automatically reads context.md when connected
- Follows your formatting rules
- Bullet points, 30-day window, etc.

### Stage 4: Enhance Features

**Possible additions:**
1. **Location filtering**
   - Add "location" parameter to search_concerts
   - Filter concerts by city/country

2. **Date range**
   - Add "startDate" and "endDate" parameters
   - Flexible time windows

3. **Multiple artists**
   - Accept array of artists
   - Group results by artist (as per context.md)

4. **Caching**
   - Cache API responses for a few minutes
   - Reduce API calls, improve speed

5. **Error handling**
   - Handle API failures gracefully
   - Return meaningful error messages

6. **Logging**
   - Log requests for debugging
   - Monitor usage

---

## Key Concepts Summary

### What is a Tool?
A **function that Claude can call** to perform an action or get information.

### What is a Resource?
A **piece of content** (file, data, context) that Claude can read for additional information.

### What is a Server?
A **program that exposes tools and resources** to Claude via the MCP protocol.

### What is a Transport?
The **communication channel** between Claude and your server (we use stdio).

### What is a Schema?
A **JSON Schema definition** that describes the structure of inputs/outputs.

---

## Architecture Diagram

```
┌─────────────────────────────────────┐
│         User                        │
│  "Are there Coldplay concerts?"    │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│      Claude Desktop App             │
│  - Understands natural language     │
│  - Decides which tool to use        │
│  - Formats results for user         │
└──────────────┬──────────────────────┘
               │
               │ MCP Protocol (stdio)
               │ JSON-RPC Messages
               │
               ▼
┌─────────────────────────────────────┐
│      Your MCP Server (Node.js)      │
│  - Receives tool calls              │
│  - Processes requests               │
│  - Fetches data (API/Database)      │
│  - Returns structured data          │
└──────────────┬──────────────────────┘
               │
               │ HTTP Request
               │
               ▼
┌─────────────────────────────────────┐
│      External Concert API           │
│  - Ticketmaster / Bandsintown       │
│  - Has real concert data            │
│  - Returns JSON response            │
└─────────────────────────────────────┘
```

---

## Learning Path Recap

### What You've Learned

1. **What MCP is**: A protocol for connecting Claude to external tools
2. **How it works**: Request-response pattern over stdio
3. **Server structure**: Tool definitions + handlers
4. **Configuration**: How to connect Claude Desktop to your server
5. **Tool design**: Name, description, input schema, handler
6. **Data flow**: User → Claude → MCP Server → API → back

### What You've Built

1. ✅ A working MCP server
2. ✅ A tool (search_concerts) that Claude can call
3. ✅ Integration with Claude Desktop
4. ✅ End-to-end working demo (with fake data)

### What's Next

1. ⏭️ Integrate real concert API
2. ⏭️ Add context.md as a resource
3. ⏭️ Implement advanced features
4. ⏭️ Deploy and share

---

## Glossary

**MCP (Model Context Protocol)**: A standardized protocol for AI assistants to interact with external tools and data sources.

**MCP Server**: A program that exposes tools and resources via the MCP protocol.

**Tool**: A function that Claude can call to perform an action or retrieve information.

**Resource**: Content (files, data, context) that Claude can read.

**Transport**: The communication channel between Claude and the MCP server (we use stdio).

**stdio (Standard Input/Output)**: A way for programs to communicate via text streams.

**JSON-RPC**: A remote procedure call protocol using JSON format.

**Schema**: A definition of data structure (what fields exist, their types, etc.).

**Handler**: A function that responds to specific types of requests.

---

## Additional Resources

### Official Documentation
- MCP Official Site: https://modelcontextprotocol.io/
- MCP SDK Docs: https://github.com/modelcontextprotocol/sdk
- Claude Desktop: https://claude.ai/download

### APIs for Concert Data
- Ticketmaster API: https://developer.ticketmaster.com/
- Bandsintown API: https://www.bandsintown.com/api
- Songkick API: https://www.songkick.com/developer

### Related Technologies
- Node.js: https://nodejs.org/
- JSON Schema: https://json-schema.org/
- JSON-RPC: https://www.jsonrpc.org/

---

## Conclusion

You've successfully built your first MCP server! You now understand:

- The architecture of MCP
- How Claude communicates with external tools
- How to define and implement tools
- How to connect everything together

This is just the beginning. The real power of MCP comes when you:
- Connect to real APIs
- Build multiple tools
- Create sophisticated workflows
- Integrate with your own data sources

The pattern you've learned here applies to **any MCP server** you build in the future, whether it's for:
- Weather data
- Database queries
- File operations
- Web scraping
- And much more!

Keep experimenting and building! 🚀

---

**Document Version:** 1.0
**Date:** October 24, 2025
**Project:** mcp-for-claude-chat
**Author:** Built with Claude Code
