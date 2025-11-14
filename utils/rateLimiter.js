/**
 * Rate limiter for API requests
 * Ensures we don't exceed the IPM (Images Per Minute) limit
 */
class RateLimiter {
  constructor(limit = 500) {
    this.limit = limit; // Images per minute
    this.queue = [];
    this.processing = false;
    this.requestTimes = [];
  }

  /**
   * Acquire permission to make a request
   * @returns {Promise<void>}
   */
  async acquire() {
    return new Promise((resolve) => {
      this.queue.push(resolve);
      this.processQueue();
    });
  }

  /**
   * Process the request queue with rate limiting
   */
  async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const now = Date.now();
      const oneMinuteAgo = now - 60000;

      // Remove timestamps older than 1 minute
      this.requestTimes = this.requestTimes.filter(time => time > oneMinuteAgo);

      if (this.requestTimes.length < this.limit) {
        // We can process the request
        this.requestTimes.push(now);
        const resolve = this.queue.shift();
        resolve();
      } else {
        // We've hit the limit, wait until we can process more
        const oldestRequest = this.requestTimes[0];
        const waitTime = oldestRequest + 60000 - now + 100; // Add 100ms buffer

        console.log(`Rate limit reached. Waiting ${Math.round(waitTime)}ms...`);
        await this.sleep(waitTime);
      }
    }

    this.processing = false;
  }

  /**
   * Sleep for specified milliseconds
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise<void>}
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get current rate limit status
   * @returns {Object}
   */
  getStatus() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const recentRequests = this.requestTimes.filter(time => time > oneMinuteAgo);

    return {
      limit: this.limit,
      current: recentRequests.length,
      remaining: this.limit - recentRequests.length,
      queueLength: this.queue.length
    };
  }
}

module.exports = RateLimiter;
