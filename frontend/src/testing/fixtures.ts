import { Customer } from '../app/customer.service';

/** Sample customer shared by the unit tests. */
export const ada: Customer = {
  id: 1,
  firstName: 'Ada',
  lastName: 'Lovelace',
  dateOfBirth: '1815-12-10',
  customerImage: { key: '1_ada.png', url: 'http://images/ada.png' },
  address: { street: '12 St James Sq', town: 'London', county: 'Middlesex', postcode: 'SW1Y4JH' },
};
