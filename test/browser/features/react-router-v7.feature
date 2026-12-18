# react router doesn't work in Chrome 61 as AbortController does not exist
# react router 7 uses syntax that Firefox 60 and Safari 11 can't parse
@skip_chrome_61
@skip_firefox_60
@skip_safari_11
@skip_on_cdn_build
Feature: React router 7

    Scenario: React route change spans are automatically instrumented
        Given I navigate to the test URL "/docs/react-router-v7"
        And I click the element "change-route"
        Then I wait to receive a span named "[RouteChange]/contacts/:contactId"
        Then a span named "[RouteChange]/contacts/:contactId" contains the attributes:
            | attribute                                 | type         | value                |
            | bugsnag.span.category                     | stringValue  | route_change         |
            | bugsnag.browser.page.title                | stringValue  | Contact 1            |
            | bugsnag.browser.page.route                | stringValue  | /contacts/:contactId |
            | bugsnag.browser.page.previous_route       | stringValue  | /                    |
            | bugsnag.browser.page.route_change.trigger | stringValue  | pushState            |
