CREATE TABLE `betaInvites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`codeHash` varchar(64) NOT NULL,
	`usedBy` int,
	`usedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `betaInvites_id` PRIMARY KEY(`id`),
	CONSTRAINT `betaInvites_codeHash_unique` UNIQUE(`codeHash`)
);
--> statement-breakpoint
CREATE TABLE `platformSettings` (
	`key` varchar(64) NOT NULL,
	`value` varchar(160) NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `platformSettings_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
ALTER TABLE `purchases` MODIFY COLUMN `kind` enum('coin_pack','coffee','premium','donation') NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `betaAccessUntil` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD `betaInviteId` int;--> statement-breakpoint
ALTER TABLE `users` ADD `donor` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `betaInvites` ADD CONSTRAINT `betaInvites_usedBy_users_id_fk` FOREIGN KEY (`usedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;