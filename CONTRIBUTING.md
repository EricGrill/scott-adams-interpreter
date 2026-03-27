# Contributing to Scott Adams Interpreter

Thank you for your interest in contributing to the Scott Adams Interpreter project! This document provides guidelines and instructions for contributing.

## Code of Conduct

This project and everyone participating in it is governed by our commitment to providing a welcoming and inspiring experience for all.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the existing issues to see if the problem has already been reported. When you are creating a bug report, please include as many details as possible:

- **Use a clear and descriptive title**
- **Describe the exact steps to reproduce the problem**
- **Provide specific examples to demonstrate the steps**
- **Describe the behavior you observed and what behavior you expected**
- **Include screenshots if applicable**

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

- **Use a clear and descriptive title**
- **Provide a step-by-step description of the suggested enhancement**
- **Provide specific examples to demonstrate the enhancement**
- **Explain why this enhancement would be useful**

### Pull Requests

1. Fork the repository
2. Create a new branch from `master` for your feature or bug fix
3. Make your changes
4. Ensure your code follows the existing code style (run `npm run lint`)
5. Add or update tests as necessary
6. Update documentation if needed
7. Submit a pull request

## Development Setup

### Prerequisites

- Node.js 20+
- npm or yarn

### Setup Steps

```bash
# Clone your fork
git clone https://github.com/your-username/scott-adams-interpreter.git
cd scott-adams-interpreter

# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Style Guidelines

### TypeScript/JavaScript

- Use TypeScript for all new code
- Follow the existing code style
- Run `npm run lint` before committing

### Components

- Use functional components with hooks
- Keep components focused and modular
- Use Tailwind CSS for styling

### Commits

- Use clear, descriptive commit messages
- Reference issues and pull requests where appropriate

## Testing

- Add tests for new features
- Ensure all tests pass before submitting PR
- Run tests with `npm test` (when available)

## Documentation

- Update the README.md if you change functionality
- Add JSDoc comments for public APIs
- Keep the docs/ directory updated

## Questions?

Feel free to open an issue for questions or join discussions in existing issues.

Thank you for contributing!
