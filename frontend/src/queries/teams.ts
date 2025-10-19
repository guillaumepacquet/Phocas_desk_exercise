import { graphql } from '../generated';

export const TEAM_QUERY = graphql(`
  query teams {
    teams {
      id
      name
      members {
        id
        name
      }
    }
  }
`);

export const PUT_TEAM = graphql(`
  mutation putTeam($id: ID, $name: String!) {
    putTeam(id: $id, name: $name) {
      id
      name
      members {
        id
        name
      }
    }
  }
  `);

export const REMOVE_FROM_TEAM = graphql(`
  mutation removeFromTeam($userId: ID!) {
    removeFromTeam(userId: $userId) {
      id
      name
      team {
        id
        name
      }
    }
  }
  `);
