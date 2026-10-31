start cmd /k "cd frontend && npm run dev"
start cmd /k "cd backend && npm run dev"
start cmd /k "cd local-be-v2 && cd companion && set NEXUS_BACKEND_URL=ws://localhost:3100 && dotnet run --service"
start cmd /k "cd local-be-v2 && cd nexus && npm run dev"