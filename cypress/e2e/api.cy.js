/// <reference types="cypress" />

describe('Contact List API Tests', () => {
    const baseUrl = 'https://thinking-tester-contact-list.herokuapp.com';
    let userToken;
    const randomSuffix = () => Math.random().toString(36).substring(2, 10);
    const testUser = {
        firstName: 'Test',
        lastName: 'User',
        email: `test-${randomSuffix()}@fake.com`,
        password: 'myPassword123'
    };

    // Create a user that can be used across login and logout tests
    before(() => {
        cy.request('POST', `${baseUrl}/users`, testUser).then((response) => {
            // This user is created once for the entire test suite
        });
    });

    context('POST /users', () => {
        it('1. should register a new user successfully', () => {
            const newUser = {
                firstName: 'New',
                lastName: 'User',
                email: `new-${randomSuffix()}@fake.com`,
                password: 'password123'
            };
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users`,
                body: newUser
            }).then((response) => {
                expect(response.status).to.eq(201);
                expect(response.body).to.have.property('user');
                expect(response.body.user.email).to.eq(newUser.email);
                expect(response.body).to.have.property('token');
            });
        });

        it('2. should fail to register with an existing email', () => {
            // Use the user created in the 'before' hook
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users`,
                body: testUser, // Attempt to register the same user again
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.eq(400);
                expect(response.body).to.have.property('message', 'Email address is already in use');
            });
        });

        it('3. should fail to register with an invalid email format', () => {
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users`,
                body: {
                    firstName: 'Test',
                    lastName: 'User',
                    email: 'invalid-email',
                    password: 'myPassword123'
                },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.eq(400);
                expect(response.body.errors.email).to.have.property('message', 'Email is invalid');
            });
        });

        it('4. should fail to register with a short password', () => {
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users`,
                body: {
                    firstName: 'Test',
                    lastName: 'User',
                    email: `shortpass-${randomSuffix()}@fake.com`,
                    password: '123'
                },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.eq(400);
                expect(response.body.errors.password.message).to.include('is shorter than the minimum allowed length (7)');
            });
        });
    });

    context('POST /users/login', () => {
        it('5. should login successfully with valid credentials', () => {
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users/login`,
                body: {
                    email: testUser.email,
                    password: testUser.password
                }
            }).then((response) => {
                expect(response.status).to.eq(200);
                expect(response.body).to.have.property('token');
                userToken = response.body.token; // Save token for logout test
            });
        });

        it('6. should fail to login with an incorrect password', () => {
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users/login`,
                body: {
                    email: testUser.email,
                    password: 'wrongPassword'
                },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.eq(401);
                expect(response.body).to.be.undefined;
            });
        });

        it('7. should fail to login with a non-existent email', () => {
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users/login`,
                body: {
                    email: 'nonexistent@fake.com',
                    password: 'anyPassword'
                },
                failOnStatusCode: false
            }).then((response) => {
                expect(response.status).to.eq(401);
                expect(response.body).to.be.undefined;
            });
        });
    });

    context('POST /users/logout', () => {
        beforeEach(() => {
            // Ensure we have a logged-in user and a token before each logout test
            cy.request('POST', `${baseUrl}/users/login`, {
                email: testUser.email,
                password: testUser.password
            }).then((response) => {
                userToken = response.body.token;
            });
        });

        it('8. should logout successfully', () => {
            cy.request({
                method: 'POST',
                url: `${baseUrl}/users/logout`,
                headers: {
                    'Authorization': `Bearer ${userToken}`
                }
            }).then((response) => {
                expect(response.status).to.eq(200);
            });
        });
    });
});
