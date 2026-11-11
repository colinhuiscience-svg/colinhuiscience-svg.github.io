ALTER TABLE `users` ADD `aiCredits` int DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `aiCreditsResetAt` timestamp;