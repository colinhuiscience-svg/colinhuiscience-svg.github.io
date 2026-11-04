CREATE TABLE `articles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`authorId` int NOT NULL,
	`title` varchar(240) NOT NULL,
	`abstract` text,
	`body` text NOT NULL,
	`focus` varchar(160) NOT NULL,
	`tags` text,
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`publishedAt` timestamp,
	CONSTRAINT `articles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `coinTransactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`amount` int NOT NULL,
	`kind` varchar(64) NOT NULL,
	`description` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `coinTransactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `conciergeMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`role` enum('user','assistant') NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conciergeMessages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` int AUTO_INCREMENT NOT NULL,
	`articleId` int NOT NULL,
	`authorId` int NOT NULL,
	`body` text NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`aiScore` int,
	`aiReason` text,
	`rewardAmount` int NOT NULL DEFAULT 0,
	`rewardedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `purchases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`kind` enum('coin_pack','coffee','premium') NOT NULL,
	`amountCents` int NOT NULL,
	`coinAmount` int NOT NULL DEFAULT 0,
	`stripeSessionId` varchar(128),
	`stripeSubscriptionId` varchar(128),
	`status` enum('processing','succeeded','cancelled','failed') NOT NULL DEFAULT 'processing',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `purchases_id` PRIMARY KEY(`id`),
	CONSTRAINT `purchases_session_idx` UNIQUE(`stripeSessionId`)
);
--> statement-breakpoint
CREATE TABLE `stripeEvents` (
	`id` varchar(128) NOT NULL,
	`type` varchar(128) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stripeEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `focus` varchar(160);--> statement-breakpoint
ALTER TABLE `users` ADD `focusValidated` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `focusValidationNote` text;--> statement-breakpoint
ALTER TABLE `users` ADD `profileBio` text;--> statement-breakpoint
ALTER TABLE `users` ADD `notificationsEnabled` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `coins` int DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `premium` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `stripeCustomerId` varchar(128);--> statement-breakpoint
ALTER TABLE `users` ADD `stripeSubscriptionId` varchar(128);--> statement-breakpoint
ALTER TABLE `articles` ADD CONSTRAINT `articles_authorId_users_id_fk` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `coinTransactions` ADD CONSTRAINT `coinTransactions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `conciergeMessages` ADD CONSTRAINT `conciergeMessages_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feedback` ADD CONSTRAINT `feedback_articleId_articles_id_fk` FOREIGN KEY (`articleId`) REFERENCES `articles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feedback` ADD CONSTRAINT `feedback_authorId_users_id_fk` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchases` ADD CONSTRAINT `purchases_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `articles_author_status_idx` ON `articles` (`authorId`,`status`);--> statement-breakpoint
CREATE INDEX `articles_published_idx` ON `articles` (`status`,`publishedAt`);--> statement-breakpoint
CREATE INDEX `coin_transactions_user_idx` ON `coinTransactions` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `concierge_messages_user_idx` ON `conciergeMessages` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `feedback_article_idx` ON `feedback` (`articleId`,`status`);--> statement-breakpoint
CREATE INDEX `feedback_author_idx` ON `feedback` (`authorId`);--> statement-breakpoint
CREATE INDEX `purchases_user_idx` ON `purchases` (`userId`,`createdAt`);