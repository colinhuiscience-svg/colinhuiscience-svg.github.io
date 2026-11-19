CREATE TABLE `testerRegistrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`track` enum('alpha','beta') NOT NULL,
	`interests` text NOT NULL,
	`device` varchar(160) NOT NULL,
	`availability` varchar(160) NOT NULL,
	`consent` boolean NOT NULL DEFAULT false,
	`status` enum('waitlist','invited','active','declined') NOT NULL DEFAULT 'waitlist',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `testerRegistrations_id` PRIMARY KEY(`id`),
	CONSTRAINT `tester_registrations_user_idx` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `testerRegistrations` ADD CONSTRAINT `testerRegistrations_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `tester_registrations_track_idx` ON `testerRegistrations` (`track`,`createdAt`);