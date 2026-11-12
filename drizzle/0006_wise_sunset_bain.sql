ALTER TABLE `users` MODIFY COLUMN `aiCredits` int NOT NULL DEFAULT 0;--> statement-breakpoint
ALTER TABLE `users` ADD `planTier` enum('free','wisp','nebula','supernova') DEFAULT 'free' NOT NULL;