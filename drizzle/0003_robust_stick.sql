CREATE TABLE `paperAnnotations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`paperId` int NOT NULL,
	`quote` text NOT NULL,
	`color` enum('yellow','green') NOT NULL,
	`note` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `paperAnnotations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `researchNotes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`paperId` int NOT NULL,
	`content` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `researchNotes_id` PRIMARY KEY(`id`),
	CONSTRAINT `research_notes_paper_user_idx` UNIQUE(`paperId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `savedPapers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`source` enum('arxiv','pubmed') NOT NULL,
	`externalId` varchar(160) NOT NULL,
	`title` text NOT NULL,
	`authors` text NOT NULL,
	`abstract` text,
	`year` int,
	`url` text NOT NULL,
	`pdfUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `savedPapers_id` PRIMARY KEY(`id`),
	CONSTRAINT `saved_papers_user_source_idx` UNIQUE(`userId`,`source`,`externalId`)
);
--> statement-breakpoint
ALTER TABLE `purchases` ADD `checkoutIdempotencyKey` varchar(128);--> statement-breakpoint
ALTER TABLE `purchases` ADD `stripeCheckoutUrl` text;--> statement-breakpoint
ALTER TABLE `users` ADD `aiProcessingConsent` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `paperAnnotations` ADD CONSTRAINT `paperAnnotations_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `paperAnnotations` ADD CONSTRAINT `paperAnnotations_paperId_savedPapers_id_fk` FOREIGN KEY (`paperId`) REFERENCES `savedPapers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `researchNotes` ADD CONSTRAINT `researchNotes_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `researchNotes` ADD CONSTRAINT `researchNotes_paperId_savedPapers_id_fk` FOREIGN KEY (`paperId`) REFERENCES `savedPapers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `savedPapers` ADD CONSTRAINT `savedPapers_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `paper_annotations_paper_idx` ON `paperAnnotations` (`paperId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `paper_annotations_user_idx` ON `paperAnnotations` (`userId`);--> statement-breakpoint
CREATE INDEX `saved_papers_user_idx` ON `savedPapers` (`userId`,`updatedAt`);