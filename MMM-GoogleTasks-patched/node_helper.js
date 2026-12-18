(function (global, factory) {
    typeof exports === 'object' && typeof module !== 'undefined' ? factory(require('logger'), require('node_helper'), require('fs'), require('googleapis'), require('date-fns')) :
    typeof define === 'function' && define.amd ? define(['logger', 'node_helper', 'fs', 'googleapis', 'date-fns'], factory) :
    (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.Log, global.NodeHelper, global.fs, global.googleapis, global.dateFns));
})(this, (function (Log, NodeHelper, fs, googleapis, dateFns) { 'use strict';

    function _interopNamespaceDefault(e) {
        var n = Object.create(null);
        if (e) {
            Object.keys(e).forEach(function (k) {
                if (k !== 'default') {
                    var d = Object.getOwnPropertyDescriptor(e, k);
                    Object.defineProperty(n, k, d.get ? d : {
                        enumerable: true,
                        get: function () { return e[k]; }
                    });
                }
            });
        }
        n.default = e;
        return Object.freeze(n);
    }

    var Log__namespace = /*#__PURE__*/_interopNamespaceDefault(Log);
    var NodeHelper__namespace = /*#__PURE__*/_interopNamespaceDefault(NodeHelper);
    var fs__namespace = /*#__PURE__*/_interopNamespaceDefault(fs);

    class LogWrapper {
        logger;
        moduleName;
        constructor(moduleName, logInstance) {
            this.logger = logInstance;
            this.moduleName = moduleName;
        }
        error(message) {
            this.logger?.error(this.formatMessage(message));
        }
        warn(message) {
            this.logger?.warn(this.formatMessage(message));
        }
        info(message) {
            this.logger?.info(this.formatMessage(message));
        }
        log(message) {
            this.logger?.log(this.formatMessage(message));
        }
        formatMessage(message) {
            return `[${this.moduleName}] - ${message}`;
        }
    }

    const isDataConfig = (obj) => {
        if (typeof obj === "object" && obj) {
            return "accounts" in obj && "plannedTasks" in obj && "maxResults" in obj && "tokenPath" in obj && "credentialPath" in obj && "showCompleted" in obj;
        }
        return false;
    };

    var ModuleNotification;
    (function (ModuleNotification) {
        ModuleNotification["RETRIEVE"] = "GET_GOOGLE_TASKS";
        ModuleNotification["CONFIG"] = "CONFIGURE_GOOGLE_TASKS";
        ModuleNotification["RESULTS"] = "GOOGLE_TASKS_RESULT";
        ModuleNotification["ERROR"] = "GOOGLE_TASKS_RETRIEVE_ERROR";
    })(ModuleNotification || (ModuleNotification = {}));

    class GoogleTaskService {
        taskService;
        pending = false;
        dataConfig;
        logger;
        accountTokens;
        credentials;
        constructor(config, logger, credentials, accountTokens) {
            this.dataConfig = config;
            this.logger = logger;
            this.accountTokens = accountTokens;
            this.credentials = credentials;
        }
        async getGoogleTasks() {
            if (this.pending) {
                return;
            }
            this.pending = true;
            return this.getTasksForAllAccounts(this.dataConfig.plannedTasks.enable);
        }
        async getListTasks(accountConfig, listId, listTitle, maxResults, showCompleted, showHidden, maxDate) {
            if (!this.taskService) {
                this.logger.error("Task Service not initialized");
                return [];
            }
            const tasks = [];
            try {
                const weekStart = new Date();
                weekStart.setHours(0, 0, 0, 0);
                weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
                const openRes = await this.taskService.tasks.list({
                    tasklist: listId,
                    maxResults: maxResults,
                    showCompleted: false,
                    dueMax: maxDate
                });
                const items = [...(openRes.data.items ?? [])];
                if (showCompleted) {
                    const doneRes = await this.taskService.tasks.list({
                        tasklist: listId,
                        maxResults: maxResults,
                        showCompleted: true,
                        showHidden: true,
                        completedMin: weekStart.toISOString(),
                        dueMax: maxDate
                    });
                    (doneRes.data.items ?? []).forEach((g) => {
                        if (!items.some((e) => e.id === g.id)) {
                            items.push(g);
                        }
                    });
                }
                items.forEach((gTask) => {
                    tasks.push({
                        id: gTask.id ?? "",
                        account: accountConfig.name,
                        title: gTask.title ?? "No Title",
                        parent: gTask.parent ?? undefined,
                        position: gTask.position ? parseInt(gTask.position) : -1,
                        notes: gTask.notes ?? undefined,
                        status: gTask.status ?? undefined,
                        due: gTask.due ?? undefined,
                        completed: gTask.completed ?? undefined,
                        list: listTitle
                    });
                });
            }
            catch (e) {
                if (e.response) {
                    const err = e;
                    this.logger.error(err.message);
                }
                this.logger.error("Error getting tasks");
            }
            return tasks;
        }
        includeList(listName, accountConfig) {
            if (listName === undefined || listName === null) {
                return false;
            }
            if (accountConfig.includedLists.length === 0) {
                return true;
            }
            const regExp = RegExp(listName, 'g');
            return accountConfig.includedLists.some((list) => regExp.exec(list));
        }
        setTaskServiceWithCredentials(token) {
            const { client_secret, client_id, redirect_uris } = this.credentials.installed;
            const authClient = new googleapis.google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);
            authClient.setCredentials(token);
            this.taskService = new googleapis.tasks_v1.Tasks({ auth: authClient });
        }
        async getTasksForAllAccounts(planned) {
            const tasks = [];
            for (const configAccount of this.dataConfig.accounts) {
                const accountToken = this.accountTokens.find((element) => element.account === configAccount.name);
                if (accountToken) {
                    this.setTaskServiceWithCredentials(accountToken.token);
                    const accountTasks = await this.getAccountTasks(configAccount, planned);
                    if (accountTasks) {
                        tasks.push(...accountTasks);
                    }
                }
                else {
                    this.logger.error(`No token found for account ${configAccount.name}`);
                }
            }
            const taskData = {
                tasks
            };
            this.pending = false;
            return taskData;
        }
        async getAccountTasks(accountConfig, planned) {
            if (!this.taskService) {
                this.logger.error("Task Service not initialized");
                return undefined;
            }
            const tasks = [];
            const listsResponse = await this.taskService.tasklists.list({ maxResults: 25 });
            const maxDate = dateFns.formatRFC3339(dateFns.add(Date.now(), this.dataConfig.plannedTasks.duration));
            this.logger.info(`Max date: ${maxDate}`);
            for (const list of listsResponse.data.items ?? []) {
                this.logger.info(`Checking list ${list.title}`);
                if (this.includeList(list.title, accountConfig) && list.id !== undefined && list.id !== null) {
                    this.logger.info(`Including list ${list.title}`);
                    const listTasks = await this.getListTasks(accountConfig, list.id, list.title ?? "", planned ? 100 : this.dataConfig.maxResults, this.dataConfig.showCompleted, this.dataConfig.showCompleted, planned ? maxDate : undefined);
                    this.logger.info(`Found ${listTasks.length} tasks`);
                    tasks.push(...listTasks);
                    this.logger.info(`Total tasks = ${tasks.length}`);
                }
            }
            return tasks;
        }
        checkFetchStatus(response) {
            if (response.ok) {
                return response;
            }
            else {
                throw Error(response.statusText);
            }
        }
    }

    const logger = new LogWrapper("MMM-GoogleTasks", Log__namespace);
    module.exports = NodeHelper.create({
        config: {},
        start: function () {
            logger.log("Starting node helper for: " + this.name);
        },
        socketNotificationReceived: function (notification, payload) {
            if (notification === ModuleNotification.CONFIG) {
                if (isDataConfig(payload)) {
                    this.config = payload;
                    this.setupTaskService();
                }
                else {
                    logger.error("Invalid configuration payload");
                }
            }
            else if (notification === ModuleNotification.RETRIEVE) {
                if (!this.taskService) {
                    logger.error("Task Service not configured.");
                }
                else {
                    this.getList(payload);
                }
            }
        },
        setupTaskService: function () {
            if (!fs__namespace.existsSync(this.config.credentialPath)) {
                logger.error("No credentials file found.");
            }
            if (!fs__namespace.existsSync(this.config.tokenPath)) {
                logger.error("No token file found");
            }
            const credentialContent = fs__namespace.readFileSync(this.config.credentialPath, "utf-8");
            const tokenContent = fs__namespace.readFileSync(this.config.tokenPath, "utf-8");
            const credentialConfig = JSON.parse(credentialContent);
            const accounts = JSON.parse(tokenContent);
            this.taskService = new GoogleTaskService(this.config, logger, credentialConfig, accounts);
        },
        getList: async function () {
            if (!this.taskService) {
                logger.log("Refresh required");
                return;
            }
            try {
                const payload = await this.taskService.getGoogleTasks();
                if (payload) {
                    logger.info(`Sending ${payload.tasks.length} tasks to frontend`);
                    this.sendSocketNotification(ModuleNotification.RESULTS, payload);
                }
                else {
                    logger.warn("No payload returned from Google Tasks");
                }
            }
            catch (e) {
                if (e.response) {
                    const err = e;
                    logger.error(err.message);
                }
                else {
                    logger.error(`Error retrieving Google Tasks: ${e}`);
                }
            }
        }
    });

}));
