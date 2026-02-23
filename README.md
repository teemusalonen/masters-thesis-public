# Green Coding and Energy Efficiency in REST APIs: Empirical Evaluation

These are the public test applications **meant to be run locally**, developed for the practical portion of my Thesis (Msc in Technology - Information and Communication Technology.)

## Technology-related tests

These tests consist of alike versions of a REST API being performance tested by bombarding them with requests in a predictable and reproducible way in order to be able to compare the test results. This is done using scripts such as `client-script.py` and `client-script.mjs`. The energy consumption of each implementation will be measured during the running of the test by utilizing the PowerGoblin tool, after which the results can be compared and analyzed between the implementations.

The `client-script.mjs` utilizes the k6 tool and can be run with Node.js

### Running the tests

All the SUTs utilize a MongoDB database. Both the database and the actual SUT are run on top of docker. The applications use port `9090` since powergoblin uses `8080`

#### Gin

You must build the application into a docker image before running it by using `docker build -t gin .`. The application can be run via docker using `docker compose up`. This will start up two containers, one of which is the database and the other is the Gin application.

#### Spring boot

You must build the application into a docker image before running it by using `docker build -t springboot .`. The application can be run via docker using `docker compose up`. This will start up two containers, one of which is the database and the other is the Spring boot application.

#### Laravel

You must build the application into a docker image before running it by using `docker build -t laravel .`. The application can be run via docker using `docker compose up`. This will start up two containers, one of which is the database and the other is the Laravel application.

## Technology-agnostic tests

These tests represent green coding practices that can be implemented on a REST web service regardless of the underlying programming language and framework (etc.) used.

# Other viable information

The command for running PowerGoblin from a local Zip distribution is `powergoblin/bin/power --http`
