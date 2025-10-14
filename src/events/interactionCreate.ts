// src/events/interactionCreate.ts
import { Interaction } from "discord.js";

export default {
    name: "interactionCreate",
    once: false,
    async execute(interaction: Interaction) {
        // Only handle commands
        if (!interaction.isChatInputCommand()) return;

        const command = (interaction.client as any).commands.get(interaction.commandName);

        if (!command) {
            console.warn(`⚠️ No command matching ${interaction.commandName} found.`);
            return;
        }

        try {
            // ✅ reply to the interaction
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: 'There was an error executing that command.', ephemeral: true });
            }
        }
    },
};
