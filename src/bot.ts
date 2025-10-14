import {
    Client,
    GatewayIntentBits,
    Collection,
    REST,
    Routes,
    type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

// Support __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ----------------------------
// 1️⃣ Initialize client
// ----------------------------
const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

// Extend client type to hold commands
(client as any).commands = new Collection<string, any>();

// ----------------------------
// 2️⃣ Load all commands
// ----------------------------
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".ts") || file.endsWith(".js"));

const commandsJSON: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const commandModule = await import(filePath);
    const command = commandModule.default;

    if (!command?.data || !command?.execute) {
        console.warn(`⚠️ Skipping invalid command file: ${file}`);
        continue;
    }

    (client as any).commands.set(command.data.name, command);
    commandsJSON.push(command.data.toJSON());
}

// ----------------------------
// 3️⃣ Auto-register commands
// ----------------------------
const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID; // Application (bot) ID

if (!token || !clientId) {
    throw new Error("❌ Missing DISCORD_TOKEN or CLIENT_ID in .env");
}

const rest = new REST({ version: "10" }).setToken(token);

try {
    console.log("🔄 Registering slash commands with Discord...");
    await rest.put(Routes.applicationCommands(clientId), { body: commandsJSON });
    console.log(`✅ Successfully registered ${commandsJSON.length} command(s).`);
} catch (error) {
    console.error("❌ Failed to register commands:", error);
}

// ----------------------------
// 4️⃣ Load events dynamically
// ----------------------------
const eventsPath = path.join(__dirname, "events");
const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file) => file.endsWith(".ts") || file.endsWith(".js"));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const eventModule = await import(filePath);
    const event = eventModule.default;

    if (event?.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}

// ----------------------------
// 5️⃣ Login
// ----------------------------
await client.login(token);
