# TaskNote

A mobile app for managing personal tasks, notes, and deadlines, built with React Native, Expo, and TypeScript.

## Features

- Account registration and login
- Create, edit, and organize tasks and notes
- Task priorities, deadlines, and reminders
- Calendar view
- Search, filtering, and sorting
- Light and dark themes
- AWS cloud integration using Cognito, API Gateway, Lambda, and DynamoDB

## Requirements

- Node.js 24 and npm
- An Android phone with Expo Go compatible with Expo SDK 58, or a configured Android emulator
- Internet access for installing dependencies and using cloud mode

## Run on Another PC

1. Clone or download this repository.
2. Open PowerShell in the project folder.
3. Install the mobile app dependencies:

   ```powershell
   cd tasknote/mobile
   npm ci
   ```

4. Configure the app using one of the options below.

### Use the Existing AWS Backend

Copy `tasknote/mobile/.env` from the configured PC into the same location on the new PC.

The `.env` file is excluded from Git, so cloning the repository does not include it.

Its configuration contains:

```dotenv
EXPO_PUBLIC_APP_MODE=cloud
EXPO_PUBLIC_API_URL=your-api-url
EXPO_PUBLIC_AWS_REGION=your-aws-region
EXPO_PUBLIC_COGNITO_USER_POOL_ID=your-user-pool-id
EXPO_PUBLIC_COGNITO_CLIENT_ID=your-app-client-id
```

Use the actual configuration values from the existing environment. Never put AWS access keys or secrets in this file.

You do not need to redeploy AWS or start the local backend to run the mobile app against an existing deployment.

### Run Locally Without AWS

If you do not have cloud configuration, create the local environment file:

```powershell
Copy-Item .env.example .env
```

The example uses mock mode, which stores accounts, tasks, and notes locally on the device.

For mock registration, use verification code **123456**. No verification email is sent.

## Start the App

From `tasknote/mobile`, run:

```powershell
npm start
```

Connect your phone and PC to the same Wi-Fi, then scan the QR code using Expo Go.

If the phone cannot connect, stop the server with **Ctrl+C** and run:

```powershell
npx expo start --tunnel
```

For a configured Android emulator:

```powershell
npm run android
```

Keep the terminal running while using the app through Expo.

## Data Storage

- **Cloud mode:** Uses the configured AWS backend. Sign in with the same account to access that account’s cloud records.
- **Mock mode:** Stores records on the device. Copying the project to another PC does not transfer local records to a new phone or emulator.

## Project Structure

```text
tasknote/
├── mobile/           # Expo mobile application
├── backend/          # Backend services and local API harness
├── infrastructure/   # AWS SAM infrastructure template
└── docs/             # Architecture, testing, and setup documentation
```

## Documentation

- [Detailed installation guide](tasknote/README.md)
- [Feature checklist](tasknote/docs/CHECKLIST.md)
- [Architecture](tasknote/docs/ARCHITECTURE.md)
- [API documentation](tasknote/docs/API.md)
- [AWS setup and handoff](tasknote/docs/AWS-HANDOFF.md)
- [Testing guide](tasknote/docs/TESTING.md)
