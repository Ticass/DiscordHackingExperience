import { REST, Routes } from "discord.js";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const commands: any[] = [];
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith(".ts") || file.endsWith(".js"));

for (const file of commandFiles) {
    const command = (await import(path.join(commandsPath, file))).default;
    if (command && command.data) {
        commands.push(command.data.toJSON());
    }
}

// --- Required ENV variables ---
const token = process.env.DISCORD_TOKEN!;
const clientId = process.env.CLIENT_ID!; // add this to .env
const guildId = process.env.GUILD_ID; // optional, for testing in one guild

const rest = new REST({ version: "10" }).setToken(token);

try {
    console.log(`🚀 Registering ${commands.length} slash commands...`);
    if (guildId) {
        await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
        console.log(`✅ Registered ${commands.length} guild commands for guild ${guildId}`);
    } else {
        await rest.put(Routes.applicationCommands(clientId), { body: commands });
        console.log(`✅ Registered ${commands.length} global commands`);
    }
} catch (error) {
    console.error("❌ Error registering commands:", error);
}
