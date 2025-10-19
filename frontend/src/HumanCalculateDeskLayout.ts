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
  if (!peopleHaveDogs(people)) {
    //sort by team only
    return sortByTeam(people);
  }

  const groupedPeople = groupByTeam(people);

  const newLayout: Person[] = [];
  let avoidFirst = true;
  groupedPeople.forEach((team) => {
    newLayout.push(...orderDesk(team, avoidFirst));
    avoidFirst = !avoidFirst;
  });

  return newLayout;
};

const peopleHaveDogs = (people: Person[]): boolean => {
  return people.some((person) => person.dogStatus === DogStatus.Have);
};

const sortByTeam = (people: Person[]): Person[] => {
  return people.sort((a, b) => {
    if (a.team?.id === undefined && b.team?.id === undefined) {
      return 0;
    }

    if (a.team?.id === undefined) {
      return 1;
    }

    if (b.team?.id === undefined) {
      return -1;
    }

    return Number.parseInt(a.team.id) - Number.parseInt(b.team.id);
  });
};

const groupByTeam = (people: Person[]): Map<string, Person[]> => {
  return Map.groupBy(people, (item: Person) => {
    return item.team?.id ?? '0';
  });
};

const orderDesk = (people: Person[], avoidFirst = true): Person[] => {
  const newLayout: Person[] = [];

  newLayout.push(...people.filter((person) => person.dogStatus === DogStatus.Like));

  // then intertwin people with dog and people that like dogs
  const dogPeople = people.filter((person) => person.dogStatus === DogStatus.Have);
  let index = 1;
  for (const person of dogPeople) {
    newLayout.splice(index, 0, person);
    index += 2;
  }

  newLayout.unshift(...people.filter((person) => person.dogStatus === DogStatus.Avoid));

  return avoidFirst ? newLayout : newLayout.reverse();
};
