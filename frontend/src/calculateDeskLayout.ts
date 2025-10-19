import { DogStatus, type PeopleQuery } from './generated/graphql';

type Person = PeopleQuery['people'][0];

/**
 * requirements teams must sit together.
 * People who don't like dogs should be placed as far away from those who have dogs as possible.
 * People who have dogs should be placed as far apart as possible.
 * Preference to be given to people who would like to avoid dogs. See Example below
 * Desks are arranged in a single line of adjacent desks.
 * Teams sit next to each other, so the team boundary must be taken into account.
 *
 * For example, if given a single team of 5 people with the following preferences:
 * 1. Alice - likes dogs
 * 2. Bob - likes dogs
 * 3. Charlie - doesn't like dogs
 * 4. David - has a dog
 * 5. Eve - has a dog
 *
 * A valid desk layout would be:
 * Charlie(Avoid), Alice(Like), David(Has), Bob(Like), Eve(Has)
 *
 * If Bob left, then a new valid desk layout would be
 * Charlie(Avoid), Alice(Like), David(Has), Eve(Has)
 *
 * There is a test suite provided that is disabled in calculateDeskLayout.spec.ts
 * This test suite may not be exhaustive for all edge cases.
 */
export const calculateDeskLayout = (people: Person[]): Person[] => {
  // Step 1: Group people by team
  const teamGroups = new Map<string, Person[]>();

  for (const person of people) {
    const teamId = person.team?.id ?? 'none';
    if (!teamGroups.has(teamId)) {
      teamGroups.set(teamId, []);
    }
    teamGroups.get(teamId)?.push(person);
  }

  // Step 2: Sort teams to maximize distance between Have and Avoid people
  // Teams with Have people should come first, teams with Avoid people last
  const teams = Array.from(teamGroups.values());
  const sortedTeams = teams.sort((a, b) => {
    const aHasHave = a.some((p) => p.dogStatus === DogStatus.Have);
    const bHasHave = b.some((p) => p.dogStatus === DogStatus.Have);
    const aHasAvoid = a.some((p) => p.dogStatus === DogStatus.Avoid);
    const bHasAvoid = b.some((p) => p.dogStatus === DogStatus.Avoid);

    // Prioritize teams with Have people first
    if (aHasHave && !bHasHave) return -1;
    if (!aHasHave && bHasHave) return 1;

    // Then prioritize teams without Avoid people
    if (!aHasAvoid && bHasAvoid) return -1;
    if (aHasAvoid && !bHasAvoid) return 1;

    return 0;
  });

  // Step 3: Arrange each team optimally
  const result: Person[] = [];
  for (const teamMembers of sortedTeams) {
    const arranged = arrangeTeam(teamMembers);
    result.push(...arranged);
  }

  return result;
};

const arrangeTeam = (team: Person[]): Person[] => {
  // Separate people by dog status
  const avoid = team.filter((p) => p.dogStatus === DogStatus.Avoid);
  const have = team.filter((p) => p.dogStatus === DogStatus.Have);
  const like = team.filter((p) => p.dogStatus === DogStatus.Like);

  // If no people with dogs or people who avoid dogs, order doesn't matter
  if (have.length === 0 && avoid.length === 0) {
    return team;
  }

  // If no people with dogs but have people who avoid, put them at the end
  if (have.length === 0) {
    return [...like, ...avoid];
  }

  // If no people who avoid dogs, just spread out people with dogs
  if (avoid.length === 0) {
    return spreadPeopleWithDogs(have, like);
  }

  // General case: place avoid at ends, spread have, use like as buffers
  return placeOptimally(avoid, have, like);
};

const spreadPeopleWithDogs = (have: Person[], like: Person[]): Person[] => {
  const result: Person[] = [];
  const likeCopy = [...like];

  for (let i = 0; i < have.length; i++) {
    result.push(have[i]);
    // Add buffer people between those with dogs
    if (i < have.length - 1 && likeCopy.length > 0) {
      // Calculate how many buffers to add
      const remaining = have.length - i - 1;
      const buffersToAdd = Math.floor(likeCopy.length / remaining);
      for (let j = 0; j < buffersToAdd && likeCopy.length > 0; j++) {
        const person = likeCopy.shift();
        if (person) {
          result.push(person);
        }
      }
    }
  }

  // Add any remaining like people
  result.push(...likeCopy);

  return result;
};

const placeOptimally = (avoid: Person[], have: Person[], like: Person[]): Person[] => {
  const result: Person[] = [];

  // Place people who avoid dogs at the start
  result.push(...avoid);

  // Interleave people who like dogs between people who have dogs
  // This maximizes distance between people with dogs and from people who avoid dogs
  const likeCopy = [...like];

  for (let i = 0; i < have.length; i++) {
    // Add like people as buffers before each person with a dog
    if (i < have.length && likeCopy.length > 0) {
      const remaining = have.length - i;
      const buffersToAdd = Math.floor(likeCopy.length / remaining);
      for (let j = 0; j < buffersToAdd && likeCopy.length > 0; j++) {
        const person = likeCopy.shift();
        if (person) {
          result.push(person);
        }
      }
    }
    result.push(have[i]);
  }

  // Add any remaining like people
  result.push(...likeCopy);

  return result;
};
